import { ApiPropertyOptional } from '@nestjs/swagger';
import { WebsitePlatform, WebsiteStatus } from '@prisma/client';
import {
  IsEnum,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
} from 'class-validator';

export class UpdateWebsiteDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  siteName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUrl({ require_tld: false })
  siteUrl?: string;

  @ApiPropertyOptional({ enum: WebsitePlatform })
  @IsOptional()
  @IsEnum(WebsitePlatform)
  platform?: WebsitePlatform;

  @ApiPropertyOptional({ enum: WebsiteStatus })
  @IsOptional()
  @IsEnum(WebsiteStatus)
  status?: WebsiteStatus;
}
