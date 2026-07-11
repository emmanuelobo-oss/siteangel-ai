import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { WebsitePlatform } from '@prisma/client';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  MaxLength,
} from 'class-validator';

export class CreateWebsiteDto {
  @ApiProperty()
  @IsUUID()
  organizationId: string;

  @ApiProperty({ example: 'My WordPress Site' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  siteName: string;

  @ApiProperty({ example: 'https://example.com' })
  @IsUrl({ require_tld: false })
  siteUrl: string;

  @ApiPropertyOptional({
    enum: WebsitePlatform,
    default: WebsitePlatform.WORDPRESS,
  })
  @IsOptional()
  @IsEnum(WebsitePlatform)
  platform?: WebsitePlatform;
}
