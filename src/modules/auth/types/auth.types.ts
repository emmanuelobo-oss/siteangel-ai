import { User, UserRole } from '@prisma/client';

export interface JwtPayload {
  sub: string;
  email: string;
  role: UserRole;
  emailVerified: boolean;
  iat?: number;
  exp?: number;
}

export interface AuthRequestUser extends JwtPayload {}

export interface RequestMetadata {
  ipAddress?: string;
  userAgent?: string;
}


export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  expiresIn: string;
}

export type SafeUser = Omit<User, 'passwordHash'>;

export interface AuthResponse {
  user: SafeUser;
  tokens: TokenPair;
}
