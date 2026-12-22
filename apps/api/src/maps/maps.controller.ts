import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { MapsService } from './maps.service.js';
import { CreateMapDto } from './dto/create-map.dto.js';
import { CreateMarkerDto } from './dto/create-marker.dto.js';
import { UpdateMarkerDto } from './dto/update-marker.dto.js';
import { getClientIp } from '../common/client-ip.js';

@Controller('maps')
export class MapsController {
  constructor(private readonly mapsService: MapsService) {}

  @Post()
  create(@Body() dto: CreateMapDto, @Req() req: Request) {
    return this.mapsService.createMap(dto, getClientIp(req));
  }

  @Get()
  list() {
    return this.mapsService.listMaps();
  }

  @Get(':slug')
  getOne(@Param('slug') slug: string, @Req() req: Request) {
    return this.mapsService.getMapBySlug(slug, getClientIp(req));
  }

  @Post(':slug/markers')
  addMarker(
    @Param('slug') slug: string,
    @Body() dto: CreateMarkerDto,
    @Req() req: Request,
  ) {
    return this.mapsService.addMarker(slug, dto, getClientIp(req));
  }

  @Patch(':slug/markers/:markerId')
  updateMarker(
    @Param('slug') slug: string,
    @Param('markerId') markerId: string,
    @Body() dto: UpdateMarkerDto,
    @Req() req: Request,
  ) {
    return this.mapsService.updateMarker(
      slug,
      markerId,
      dto,
      getClientIp(req),
    );
  }

  @Delete(':slug')
  deleteMap(@Param('slug') slug: string, @Req() req: Request) {
    return this.mapsService.deleteMap(slug, getClientIp(req));
  }

  @Delete(':slug/markers/:markerId')
  deleteMarker(
    @Param('slug') slug: string,
    @Param('markerId') markerId: string,
    @Req() req: Request,
  ) {
    return this.mapsService.deleteMarker(slug, markerId, getClientIp(req));
  }
}