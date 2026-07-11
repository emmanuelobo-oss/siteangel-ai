import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { OrganizationRole } from '@prisma/client';
import {
  CurrentUser,
  CurrentUserPayload,
} from '../../common/decorators/current-user.decorator';
import {
  OrganizationRoleGuard,
  RequireOrganizationRoles,
} from '../../common/guards/organization-role.guard';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { AddOrganizationMemberDto } from './dto/add-member.dto';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { UpdateMemberRoleDto } from './dto/update-member-role.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { OrganizationsService } from './organizations.service';

@ApiTags('Organizations')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('organizations')
export class OrganizationsController {
  constructor(
    private readonly organizationsService: OrganizationsService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create an organization' })
  create(
    @CurrentUser() user: CurrentUserPayload,
    @Body() dto: CreateOrganizationDto,
  ) {
    return this.organizationsService.create(user.sub, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List organizations for current user' })
  findAll(@CurrentUser() user: CurrentUserPayload) {
    return this.organizationsService.findForUser(user.sub);
  }

  @Get(':organizationId')
  @ApiOperation({ summary: 'Get organization details' })
  findOne(
    @Param('organizationId') organizationId: string,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.organizationsService.findOneForUser(
      organizationId,
      user.sub,
    );
  }

  @Patch(':organizationId')
  @UseGuards(OrganizationRoleGuard)
  @RequireOrganizationRoles(
    OrganizationRole.OWNER,
    OrganizationRole.ADMIN,
  )
  update(
    @Param('organizationId') organizationId: string,
    @Body() dto: UpdateOrganizationDto,
  ) {
    return this.organizationsService.update(organizationId, dto);
  }

  @Delete(':organizationId')
  @UseGuards(OrganizationRoleGuard)
  @RequireOrganizationRoles(OrganizationRole.OWNER)
  remove(
    @Param('organizationId') organizationId: string,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.organizationsService.remove(organizationId, user.sub);
  }

  @Post(':organizationId/members')
  @UseGuards(OrganizationRoleGuard)
  @RequireOrganizationRoles(
    OrganizationRole.OWNER,
    OrganizationRole.ADMIN,
  )
  addMember(
    @Param('organizationId') organizationId: string,
    @Body() dto: AddOrganizationMemberDto,
  ) {
    return this.organizationsService.addMember(organizationId, dto);
  }

  @Patch(':organizationId/members/:memberId')
  @UseGuards(OrganizationRoleGuard)
  @RequireOrganizationRoles(
    OrganizationRole.OWNER,
    OrganizationRole.ADMIN,
  )
  updateMemberRole(
    @Param('organizationId') organizationId: string,
    @Param('memberId') memberId: string,
    @Body() dto: UpdateMemberRoleDto,
  ) {
    return this.organizationsService.updateMemberRole(
      organizationId,
      memberId,
      dto,
    );
  }

  @Delete(':organizationId/members/:memberId')
  @UseGuards(OrganizationRoleGuard)
  @RequireOrganizationRoles(
    OrganizationRole.OWNER,
    OrganizationRole.ADMIN,
  )
  removeMember(
    @Param('organizationId') organizationId: string,
    @Param('memberId') memberId: string,
  ) {
    return this.organizationsService.removeMember(
      organizationId,
      memberId,
    );
  }
}
