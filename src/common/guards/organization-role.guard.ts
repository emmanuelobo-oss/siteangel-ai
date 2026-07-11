import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { OrganizationRole } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';

export const ORGANIZATION_ROLES_KEY = 'organization_roles';

export const RequireOrganizationRoles = (...roles: OrganizationRole[]) =>
  SetMetadata(ORGANIZATION_ROLES_KEY, roles);

@Injectable()
export class OrganizationRoleGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredRoles =
      this.reflector.getAllAndOverride<OrganizationRole[]>(
        ORGANIZATION_ROLES_KEY,
        [context.getHandler(), context.getClass()],
      ) ?? [];

    if (!requiredRoles.length) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const userId = request.user?.sub;
    const organizationId =
      request.params?.organizationId ??
      request.body?.organizationId ??
      request.headers['x-organization-id'];

    if (!userId || !organizationId) {
      throw new ForbiddenException('Organization context is required.');
    }

    const membership = await this.prisma.organizationMember.findUnique({
      where: {
        organizationId_userId: {
          organizationId,
          userId,
        },
      },
      select: { role: true },
    });

    if (!membership || !requiredRoles.includes(membership.role)) {
      throw new ForbiddenException(
        'You do not have permission to perform this organization action.',
      );
    }

    request.organizationMembership = membership;
    return true;
  }
}
