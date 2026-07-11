import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { OrganizationRole, Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { AddOrganizationMemberDto } from './dto/add-member.dto';
import { UpdateMemberRoleDto } from './dto/update-member-role.dto';

@Injectable()
export class OrganizationsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: CreateOrganizationDto) {
    return this.prisma.$transaction(async (tx) => {
      const organization = await tx.organization.create({
        data: {
          name: dto.name.trim(),
          ownerId: userId,
        },
      });

      await tx.organizationMember.create({
        data: {
          organizationId: organization.id,
          userId,
          role: OrganizationRole.OWNER,
        },
      });

      return organization;
    });
  }

  async findForUser(userId: string) {
    return this.prisma.organization.findMany({
      where: {
        members: {
          some: { userId },
        },
      },
      include: {
        _count: {
          select: {
            websites: true,
            members: true,
          },
        },
        members: {
          where: { userId },
          select: { role: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOneForUser(organizationId: string, userId: string) {
    const organization = await this.prisma.organization.findFirst({
      where: {
        id: organizationId,
        members: { some: { userId } },
      },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                emailVerified: true,
                status: true,
              },
            },
          },
        },
        _count: {
          select: { websites: true, members: true },
        },
      },
    });

    if (!organization) {
      throw new NotFoundException('Organization not found.');
    }

    return organization;
  }

  async update(organizationId: string, dto: UpdateOrganizationDto) {
    try {
      return await this.prisma.organization.update({
        where: { id: organizationId },
        data: {
          ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        },
      });
    } catch (error) {
      this.throwIfNotFound(error, 'Organization not found.');
      throw error;
    }
  }

  async remove(organizationId: string, actingUserId: string) {
    const organization = await this.prisma.organization.findUnique({
      where: { id: organizationId },
      select: { ownerId: true },
    });

    if (!organization) {
      throw new NotFoundException('Organization not found.');
    }

    if (organization.ownerId !== actingUserId) {
      throw new BadRequestException(
        'Only the organization owner can delete the organization.',
      );
    }

    await this.prisma.organization.delete({
      where: { id: organizationId },
    });

    return { deleted: true };
  }

  async addMember(
    organizationId: string,
    dto: AddOrganizationMemberDto,
  ) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase().trim() },
      select: { id: true, email: true },
    });

    if (!user) {
      throw new NotFoundException(
        'The user must register before being added to an organization.',
      );
    }

    try {
      return await this.prisma.organizationMember.create({
        data: {
          organizationId,
          userId: user.id,
          role: dto.role,
        },
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('User is already a member.');
      }
      throw error;
    }
  }

  async updateMemberRole(
    organizationId: string,
    memberId: string,
    dto: UpdateMemberRoleDto,
  ) {
    const member = await this.prisma.organizationMember.findFirst({
      where: { id: memberId, organizationId },
    });

    if (!member) {
      throw new NotFoundException('Organization member not found.');
    }

    if (member.role === OrganizationRole.OWNER) {
      throw new BadRequestException(
        'The owner role cannot be changed through this endpoint.',
      );
    }

    return this.prisma.organizationMember.update({
      where: { id: member.id },
      data: { role: dto.role },
    });
  }

  async removeMember(organizationId: string, memberId: string) {
    const member = await this.prisma.organizationMember.findFirst({
      where: { id: memberId, organizationId },
    });

    if (!member) {
      throw new NotFoundException('Organization member not found.');
    }

    if (member.role === OrganizationRole.OWNER) {
      throw new BadRequestException(
        'The organization owner cannot be removed.',
      );
    }

    await this.prisma.organizationMember.delete({
      where: { id: member.id },
    });

    return { deleted: true };
  }

  private throwIfNotFound(error: unknown, message: string): never | void {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2025'
    ) {
      throw new NotFoundException(message);
    }
  }
}
