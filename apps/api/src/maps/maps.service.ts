import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { nanoid } from 'nanoid';
import { PrismaService } from '../prisma/prisma.service.js'; // keep your .js if ESM
import { CreateMapDto } from './dto/create-map.dto.js';
import { CreateMarkerDto } from './dto/create-marker.dto.js';
import { UpdateMarkerDto } from './dto/update-marker.dto.js';

@Injectable()
export class MapsService {
  constructor(private readonly prisma: PrismaService) {}

  async createMap(dto: CreateMapDto, creatorIP: string) {
    const slug = nanoid(12);
    try {
      const region = dto.region ?? 'finland';
      const allowed = ['finland', 'nordic', 'usa', 'australia-nz'] as const;
      if (!allowed.includes(region as any)) {
        throw new ConflictException('Invalid region'); // or BadRequestException
      }

      const map = await this.prisma.map.create({
        data: {
          name: dto.name,
          slug,
          creatorIP,
          region,
        },
      });

      // never expose creatorIP
      const { creatorIP: _, ...safe } = map;
      return { ...safe, enableDeletion: true };
    } catch (e: any) {
      if (e.code === 'P2002') {
        throw new ConflictException('Slug collision, try again');
      }
      throw e;
    }
  }

  async getMapBySlug(slug: string, requesterIP: string) {
    const map = await this.prisma.map.findFirst({
      where: {
        slug,
        deletedAt: null,
      },
      include: { markers: true },
    });

    if (!map) {
      throw new NotFoundException('Map not found');
    }

    const isMapCreator = map.creatorIP === requesterIP;
    const enableDeletion = isMapCreator;
    const { creatorIP: _, ...safe } = map;
    const markers = map.markers.map(({ creatorIP, ...marker }) => ({
      ...marker,
      canModify: isMapCreator || creatorIP === requesterIP,
    }));

    return {
      ...safe,
      markers,
      enableDeletion,
    };
  }

  async addMarker(
    slug: string,
    dto: CreateMarkerDto,
    creatorIP: string,
  ) {
    const map = await this.prisma.map.findFirst({
      where: { slug, deletedAt: null },
    });
    if (!map) {
      throw new NotFoundException('Map not found');
    }

    const marker = await this.prisma.marker.create({
      data: {
        name: dto.name,
        lat: dto.lat,
        lng: dto.lng,
        creatorIP,
        mapId: map.id,
      },
    });
    const { creatorIP: _, ...safe } = marker;
    return { ...safe, canModify: true };
  }

  async listMaps() {
    return this.prisma.map.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        slug: true,
        createdAt: true,
        updatedAt: true,
        _count: { select: { markers: true } },
      },
    });
  }

  /** Soft delete: set deletedAt, do not remove the row */
  async deleteMap(slug: string, requesterIP: string) {
    const map = await this.prisma.map.findFirst({
      where: { slug, deletedAt: null },
    });
    if (!map) {
      throw new NotFoundException('Map not found');
    }
    if (map.creatorIP !== requesterIP) {
      throw new ForbiddenException('Not allowed to delete this map');
    }

    await this.prisma.map.update({
      where: { id: map.id },
      data: { deletedAt: new Date() },
    });

    return { ok: true };
  }

  async deleteMarker(slug: string, markerId: string, requesterIP: string) {
    const map = await this.prisma.map.findFirst({
      where: { slug, deletedAt: null },
    });
    if (!map) {
      throw new NotFoundException('Map not found');
    }
    const marker = await this.prisma.marker.findFirst({
      where: { id: markerId, mapId: map.id },
    });
    if (!marker) {
      throw new NotFoundException('Marker not found');
    }
    if (map.creatorIP !== requesterIP && marker.creatorIP !== requesterIP) {
      throw new ForbiddenException(
        'Not allowed to edit or delete this marker',
      );
    }

    // markers stay hard-deleted unless you also soft-delete them later
    await this.prisma.marker.delete({ where: { id: markerId } });
    return { ok: true };
  }

  async updateMarker(
    slug: string,
    markerId: string,
    dto: UpdateMarkerDto,
    requesterIP: string,
  ) {
    const map = await this.prisma.map.findFirst({
      where: { slug, deletedAt: null },
    });
    if (!map) {
      throw new NotFoundException('Map not found');
    }

    const marker = await this.prisma.marker.findFirst({
      where: { id: markerId, mapId: map.id },
    });
    if (!marker) {
      throw new NotFoundException('Marker not found');
    }
    if (map.creatorIP !== requesterIP && marker.creatorIP !== requesterIP) {
      throw new ForbiddenException('Not allowed to edit this marker');
    }

    const name =
      dto.name === undefined ? marker.name : dto.name.trim();
    if (!name) {
      throw new ConflictException('Marker name cannot be empty');
    }

    const updated = await this.prisma.marker.update({
      where: { id: markerId },
      data: {
        name,
        lat: dto.lat ?? marker.lat,
        lng: dto.lng ?? marker.lng,
      },
    });
    const { creatorIP: _, ...safe } = updated;
    return { ...safe, canModify: true };
  }
}