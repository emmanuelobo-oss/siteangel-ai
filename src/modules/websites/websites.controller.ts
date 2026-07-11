import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import {
  CurrentUser,
  CurrentUserPayload,
} from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CreateWebsiteDto } from './dto/create-website.dto';
import { UpdateWebsiteDto } from './dto/update-website.dto';
import { UpdateWebsiteSettingsDto } from './dto/update-website-settings.dto';
import { WebsitesService } from './websites.service';

@ApiTags('Websites')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('websites')
export class WebsitesController {
  constructor(private readonly websitesService: WebsitesService) {}

  @Post()
  @ApiOperation({ summary: 'Register a website' })
  create(
    @CurrentUser() user: CurrentUserPayload,
    @Body() dto: CreateWebsiteDto,
  ) {
    return this.websitesService.create(user.sub, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List websites visible to current user' })
  @ApiQuery({ name: 'organizationId', required: false })
  findAll(
    @CurrentUser() user: CurrentUserPayload,
    @Query('organizationId') organizationId?: string,
  ) {
    return this.websitesService.findForUser(
      user.sub,
      organizationId,
    );
  }

  @Get(':websiteId')
  @ApiOperation({ summary: 'Get website details' })
  findOne(
    @Param('websiteId') websiteId: string,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.websitesService.findOneForUser(websiteId, user.sub);
  }

  @Patch(':websiteId')
  update(
    @Param('websiteId') websiteId: string,
    @CurrentUser() user: CurrentUserPayload,
    @Body() dto: UpdateWebsiteDto,
  ) {
    return this.websitesService.update(websiteId, user.sub, dto);
  }

  @Patch(':websiteId/settings')
  updateSettings(
    @Param('websiteId') websiteId: string,
    @CurrentUser() user: CurrentUserPayload,
    @Body() dto: UpdateWebsiteSettingsDto,
  ) {
    return this.websitesService.updateSettings(
      websiteId,
      user.sub,
      dto,
    );
  }

  @Delete(':websiteId')
  remove(
    @Param('websiteId') websiteId: string,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.websitesService.remove(websiteId, user.sub);
  }
}
