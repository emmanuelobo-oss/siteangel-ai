import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import {
  TokenType as AuthTokenType,
  Prisma,
  User,
  UserStatus,
} from '@prisma/client';
import * as argon2 from 'argon2';
import { createHash, randomBytes, randomUUID } from 'crypto';
import { PrismaService } from '../../database/prisma.service';
import { MailService } from '../mail/mail.service';
import { UsersService } from '../users/users.service';
import { ChangePasswordDto } from './dto/change-password.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { AuthResponse, JwtPayload, RequestMetadata, SafeUser, TokenPair } from './types/auth.types';


@Injectable()
export class AuthService {
  private readonly accessTtl: string;
  private readonly refreshTtlDays: number;
  private readonly verificationTtlMinutes: number;
  private readonly passwordResetTtlMinutes: number;

  constructor(
    private readonly prisma: PrismaService,
    private readonly users: UsersService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly mail: MailService,
  ) {
    this.accessTtl = this.config.get<string>('JWT_ACCESS_TTL', '15m');
    this.refreshTtlDays = this.config.get<number>('REFRESH_TOKEN_TTL_DAYS', 30);
    this.verificationTtlMinutes = this.config.get<number>('EMAIL_VERIFICATION_TTL_MINUTES', 60);
    this.passwordResetTtlMinutes = this.config.get<number>('PASSWORD_RESET_TTL_MINUTES', 30);
  }

  async register(dto: RegisterDto, metadata: RequestMetadata): Promise<AuthResponse> {
    const existing = await this.users.findByEmail(dto.email);
    if (existing) {
      throw new ConflictException('An account with this email already exists.');
    }

    const passwordHash = await argon2.hash(dto.password, { type: argon2.argon2id });
    const organizationName =
      dto.organizationName?.trim() ||
      [dto.firstName, dto.lastName].filter(Boolean).join(' ').trim() ||
      'My Organization';

    let user: User;
    try {
      user = await this.prisma.$transaction(async (tx) => {
        const created = await tx.user.create({
          data: {
            firstName: dto.firstName?.trim(),
            lastName: dto.lastName?.trim(),
            email: dto.email,
            passwordHash,
          },
        });

        await tx.organization.create({
          data: {
            name: organizationName,
            ownerId: created.id,
            members: {
              create: {
                userId: created.id,
                role: 'OWNER',
              },
            },
          },
        });
        return created;
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('An account with this email already exists.');
      }
      throw error;
    }

    await this.issueVerificationToken(user);
    const tokens = await this.createTokenPair(user, metadata);
    return { user: this.toSafeUser(user), tokens };
  }

  async login(dto: LoginDto, metadata: RequestMetadata): Promise<AuthResponse> {
    const user = await this.users.findByEmail(dto.email);
    const valid = user ? await argon2.verify(user.passwordHash, dto.password) : false;

    if (!user || !valid) {
      throw new UnauthorizedException('Invalid email or password.');
    }
    if (user.status !== UserStatus.ACTIVE) {
      throw new UnauthorizedException('This account is unavailable.');
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const tokens = await this.createTokenPair(user, metadata);
    return { user: this.toSafeUser(user), tokens };
  }

  async refresh(rawToken: string, metadata: RequestMetadata): Promise<TokenPair> {
    const tokenHash = this.hashToken(rawToken);
    const session = await this.prisma.refreshSession.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!session) {
      throw new UnauthorizedException('Invalid refresh token.');
    }

    if (session.revokedAt) {
      await this.prisma.refreshSession.updateMany({
        where: { familyId: session.familyId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedException('Refresh token reuse detected. Please sign in again.');
    }

    if (session.expiresAt <= new Date() || session.user.status !== UserStatus.ACTIVE) {
      throw new UnauthorizedException('Refresh token has expired.');
    }

    const nextRawToken = this.generateOpaqueToken();
    const nextHash = this.hashToken(nextRawToken);
    const nextId = randomUUID();
    const expiresAt = this.addDays(new Date(), this.refreshTtlDays);

    await this.prisma.$transaction([
      this.prisma.refreshSession.update({
        where: { id: session.id },
        data: { revokedAt: new Date(), replacedBy: nextId, lastUsedAt: new Date() },
      }),
      this.prisma.refreshSession.create({
        data: {
          id: nextId,
          userId: session.userId,
          tokenHash: nextHash,
          familyId: session.familyId,
          expiresAt,
          ipAddress: metadata.ipAddress,
          userAgent: metadata.userAgent,
        },
      }),
    ]);

    return {
      accessToken: await this.signAccessToken(session.user),
      refreshToken: nextRawToken,
      expiresIn: this.accessTtl,
    };
  }

  async logout(rawToken: string): Promise<void> {
    await this.prisma.refreshSession.updateMany({
      where: { tokenHash: this.hashToken(rawToken), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async logoutAll(userId: string): Promise<void> {
    await this.prisma.refreshSession.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async verifyEmail(rawToken: string): Promise<void> {
    const token = await this.getUsableAuthToken(rawToken, AuthTokenType.EMAIL_VERIFICATION);
    await this.prisma.$transaction([
      this.prisma.authToken.update({ where: { id: token.id }, data: { usedAt: new Date() } }),
      this.prisma.user.update({
        where: { id: token.userId },
        data: { emailVerified: true, emailVerifiedAt: new Date() },
      }),
    ]);
  }

  async resendVerification(email: string): Promise<void> {
    const user = await this.users.findByEmail(email);
    if (user && !user.emailVerified && user.status === UserStatus.ACTIVE) {
      await this.issueVerificationToken(user);
    }
  }

  async forgotPassword(email: string): Promise<void> {
    const user = await this.users.findByEmail(email);
    if (!user || user.status !== UserStatus.ACTIVE) return;

    const rawToken = this.generateOpaqueToken();
    await this.prisma.$transaction([
      this.prisma.authToken.deleteMany({
        where: { userId: user.id, type: AuthTokenType.PASSWORD_RESET, usedAt: null },
      }),
      this.prisma.authToken.create({
        data: {
          userId: user.id,
          type: AuthTokenType.PASSWORD_RESET,
          tokenHash: this.hashToken(rawToken),
          expiresAt: this.addMinutes(new Date(), this.passwordResetTtlMinutes),
        },
      }),
    ]);
    await this.mail.sendPasswordResetEmail(user.email, rawToken);
  }

  async resetPassword(dto: ResetPasswordDto): Promise<void> {
    const token = await this.getUsableAuthToken(dto.token, AuthTokenType.PASSWORD_RESET);
    const passwordHash = await argon2.hash(dto.newPassword, { type: argon2.argon2id });
    const now = new Date();

    await this.prisma.$transaction([
      this.prisma.authToken.update({ where: { id: token.id }, data: { usedAt: now } }),
      this.prisma.user.update({
        where: { id: token.userId },
        data: { passwordHash, passwordChangedAt: now },
      }),
      this.prisma.refreshSession.updateMany({
        where: { userId: token.userId, revokedAt: null },
        data: { revokedAt: now },
      }),
    ]);
  }

  async changePassword(userId: string, dto: ChangePasswordDto): Promise<void> {
    const user = await this.users.findById(userId);
    if (!user || !(await argon2.verify(user.passwordHash, dto.currentPassword))) {
      throw new BadRequestException('Current password is incorrect.');
    }
    if (await argon2.verify(user.passwordHash, dto.newPassword)) {
      throw new BadRequestException('New password must differ from the current password.');
    }

    const now = new Date();
    const passwordHash = await argon2.hash(dto.newPassword, { type: argon2.argon2id });
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: userId },
        data: { passwordHash, passwordChangedAt: now },
      }),
      this.prisma.refreshSession.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: now },
      }),
    ]);
  }

  async me(userId: string) {
    const user = await this.users.findSafeById(userId);
    if (!user) throw new UnauthorizedException();
    return user;
  }

  private async createTokenPair(user: User, metadata: RequestMetadata): Promise<TokenPair> {
    const refreshToken = this.generateOpaqueToken();
    await this.prisma.refreshSession.create({
      data: {
        userId: user.id,
        tokenHash: this.hashToken(refreshToken),
        familyId: randomUUID(),
        expiresAt: this.addDays(new Date(), this.refreshTtlDays),
        ipAddress: metadata.ipAddress,
        userAgent: metadata.userAgent,
      },
    });

    return {
      accessToken: await this.signAccessToken(user),
      refreshToken,
      expiresIn: this.accessTtl,
    };
  }

  private signAccessToken(user: User): Promise<string> {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      emailVerified: user.emailVerified,
    };
    return this.jwt.signAsync(payload, { expiresIn: this.accessTtl as never });
  }

  private async issueVerificationToken(user: User): Promise<void> {
    const rawToken = this.generateOpaqueToken();
    await this.prisma.$transaction([
      this.prisma.authToken.deleteMany({
        where: { userId: user.id, type: AuthTokenType.EMAIL_VERIFICATION, usedAt: null },
      }),
      this.prisma.authToken.create({
        data: {
          userId: user.id,
          type: AuthTokenType.EMAIL_VERIFICATION,
          tokenHash: this.hashToken(rawToken),
          expiresAt: this.addMinutes(new Date(), this.verificationTtlMinutes),
        },
      }),
    ]);
    await this.mail.sendVerificationEmail(user.email, rawToken);
  }

  private async getUsableAuthToken(rawToken: string, type: AuthTokenType) {
    const token = await this.prisma.authToken.findUnique({
      where: { tokenHash: this.hashToken(rawToken) },
    });
    if (!token || token.type !== type || token.usedAt || token.expiresAt <= new Date()) {
      throw new BadRequestException('Token is invalid or expired.');
    }
    return token;
  }

  private generateOpaqueToken(): string {
    return randomBytes(48).toString('base64url');
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private addMinutes(date: Date, minutes: number): Date {
    return new Date(date.getTime() + minutes * 60_000);
  }

  private addDays(date: Date, days: number): Date {
    return new Date(date.getTime() + days * 86_400_000);
  }

  private toSafeUser(user: User): SafeUser {
    const { passwordHash: _passwordHash, ...safe } = user;
    return safe;
  }
}
