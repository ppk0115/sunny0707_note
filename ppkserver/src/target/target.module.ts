import { Module } from '@nestjs/common';
import { TargetController } from './target.controller';
import { TargetService } from './target.service';
import { PrismaService } from '../prisma/prisma.service';

@Module({
  controllers: [TargetController],
  providers: [TargetService, PrismaService],
})
export class TargetModule {}
