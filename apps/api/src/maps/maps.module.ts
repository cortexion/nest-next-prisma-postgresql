import { Module } from '@nestjs/common';
import { MapsController } from './maps.controller.js';
import { MapsService } from './maps.service.js';
import { PrismaModule } from '../prisma/prisma.module.js'; // adjust if needed

@Module({
  imports: [PrismaModule],
  controllers: [MapsController],
  providers: [MapsService],
})
export class MapsModule {}