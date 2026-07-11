import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsObject, IsOptional } from 'class-validator';
import type { Prisma } from '@prisma/client';

export class UpdateWebsiteSettingsDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  autoUpdatePlugins?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  autoUpdateThemes?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  autoBackup?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  autoOptimizeImages?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  autoFixBrokenLinks?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  autoGenerateContent?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  maintenanceModeEnabled?: boolean;

  @ApiPropertyOptional({ type: Object })
  @IsOptional()
  @IsObject()
  settings?: Prisma.InputJsonObject;
}
