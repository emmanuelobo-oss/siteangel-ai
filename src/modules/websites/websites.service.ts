import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, WebsitePlatform, WebsiteStatus } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { CreateWebsiteDto } from './dto/create-website.dto';
import { UpdateWebsiteDto } from './dto/update-website.dto';
import { UpdateWebsiteSettingsDto } from './dto/update-website-settings.dto';

@Injectable()
export class WebsitesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: CreateWebsiteDto) {
    await this.assertOrganizationMembership(dto.organizationId, userId);

    try {
      return await this.prisma.website.create({
        data: {
          organizationId: dto.organizationId,
          siteName: dto.siteName.trim(),
          siteUrl: this.normalizeUrl(dto.siteUrl),
          platform: dto.platform ?? WebsitePlatform.WORDPRESS,
          status: WebsiteStatus.PENDING,
          settings: {
            create: {},
          },
        },
        include: { settings: true },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'This website is already registered in the organization.',
        );
      }
      throw error;
    }
  }

  async findForUser(userId: string, organizationId?: string) {
    return this.prisma.website.findMany({
      where: {
        organization: {
          members: { some: { userId } },
        },
        ...(organizationId ? { organizationId } : {}),
      },
      include: {
        settings: true,
        organization: {
          select: { id: true, name: true },
        },
        _count: {
          select: {
            projects: true,
            aiJobs: true,
            backups: true,
            securityScans: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOneForUser(websiteId: string, userId: string) {
    const website = await this.prisma.website.findFirst({
      where: {
        id: websiteId,
        organization: {
          members: { some: { userId } },
        },
      },
      include: {
        settings: true,
        organization: {
          select: { id: true, name: true },
        },
        plugins: true,
      },
    });

    if (!website) {
      throw new NotFoundException('Website not found.');
    }

    return website;
  }

  async update(
    websiteId: string,
    userId: string,
    dto: UpdateWebsiteDto,
  ) {
    await this.findOneForUser(websiteId, userId);

    try {
      return await this.prisma.website.update({
        where: { id: websiteId },
        data: {
          ...(dto.siteName !== undefined
            ? { siteName: dto.siteName.trim() }
            : {}),
          ...(dto.siteUrl !== undefined
            ? { siteUrl: this.normalizeUrl(dto.siteUrl) }
            : {}),
          ...(dto.platform !== undefined
            ? { platform: dto.platform }
            : {}),
          ...(dto.status !== undefined ? { status: dto.status } : {}),
        },
        include: { settings: true },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'This website URL is already registered in the organization.',
        );
      }
      throw error;
    }
  }

async updateSettings(
  websiteId: string,
  userId: string,
  dto: UpdateWebsiteSettingsDto,
) {
  await this.findOneForUser(websiteId, userId);

  const settingsJson =
    dto.settings !== undefined
      ? (dto.settings as Prisma.InputJsonValue)
      : undefined;

  const createData: Prisma.WebsiteSettingsUncheckedCreateInput = {
    websiteId,
    ...(dto.autoUpdatePlugins !== undefined && {
      autoUpdatePlugins: dto.autoUpdatePlugins,
    }),
    ...(dto.autoUpdateThemes !== undefined && {
      autoUpdateThemes: dto.autoUpdateThemes,
    }),
    ...(dto.autoBackup !== undefined && {
      autoBackup: dto.autoBackup,
    }),
    ...(dto.autoOptimizeImages !== undefined && {
      autoOptimizeImages: dto.autoOptimizeImages,
    }),
    ...(dto.autoFixBrokenLinks !== undefined && {
      autoFixBrokenLinks: dto.autoFixBrokenLinks,
    }),
    ...(dto.autoGenerateContent !== undefined && {
      autoGenerateContent: dto.autoGenerateContent,
    }),
    ...(dto.maintenanceModeEnabled !== undefined && {
      maintenanceModeEnabled: dto.maintenanceModeEnabled,
    }),
    ...(settingsJson !== undefined && {
      settings: settingsJson,
    }),
  };

  const updateData: Prisma.WebsiteSettingsUncheckedUpdateInput = {
    ...(dto.autoUpdatePlugins !== undefined && {
      autoUpdatePlugins: dto.autoUpdatePlugins,
    }),
    ...(dto.autoUpdateThemes !== undefined && {
      autoUpdateThemes: dto.autoUpdateThemes,
    }),
    ...(dto.autoBackup !== undefined && {
      autoBackup: dto.autoBackup,
    }),
    ...(dto.autoOptimizeImages !== undefined && {
      autoOptimizeImages: dto.autoOptimizeImages,
    }),
    ...(dto.autoFixBrokenLinks !== undefined && {
      autoFixBrokenLinks: dto.autoFixBrokenLinks,
    }),
    ...(dto.autoGenerateContent !== undefined && {
      autoGenerateContent: dto.autoGenerateContent,
    }),
    ...(dto.maintenanceModeEnabled !== undefined && {
      maintenanceModeEnabled: dto.maintenanceModeEnabled,
    }),
    ...(settingsJson !== undefined && {
      settings: settingsJson,
    }),
  };

  return this.prisma.websiteSettings.upsert({
    where: { websiteId },
    create: createData,
    update: updateData,
  });
}

  async remove(websiteId: string, userId: string) {
    await this.findOneForUser(websiteId, userId);

    await this.prisma.website.delete({
      where: { id: websiteId },
    });

    return { deleted: true };
  }

  private async assertOrganizationMembership(
    organizationId: string,
    userId: string,
  ) {
    const membership = await this.prisma.organizationMember.findUnique({
      where: {
        organizationId_userId: {
          organizationId,
          userId,
        },
      },
    });

    if (!membership) {
      throw new NotFoundException('Organization not found.');
    }
  }

  private normalizeUrl(value: string): string {
    return value.trim().replace(/\/+$/, '');
  }
}
