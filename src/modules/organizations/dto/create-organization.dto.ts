import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateOrganizationDto {
  @ApiProperty({ example: 'SiteAngel Agency' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;
}
