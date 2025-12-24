import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Query,
  Param,
  Body,
  UseGuards,
} from '@nestjs/common';
import { TargetService } from './target.service';
import { CreateTargetDto } from './dto/create-target.dto';
import { UpdateTargetDto } from './dto/update-target.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import type { JwtPayload } from '../auth/jwt.strategy';

@Controller('/api/v1/targets')
@UseGuards(JwtAuthGuard)
export class TargetController {
  constructor(private readonly targetService: TargetService) {}

  // 查询所有目标（支持分类筛选、状态筛选）
  @Get()
  async list(
    @CurrentUser() user: JwtPayload,
    @Query('categoryId') categoryId?: number,
    @Query('status') status?: number,
  ) {
    return this.targetService.list(user.uid, categoryId, status);
  }

  // 获取目标详情
  @Get(':id')
  async detail(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
  ) {
    return this.targetService.detail(user.uid, parseInt(id));
  }

  // 获取目标打卡记录
  @Get(':id/checkins')
  async checkins(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
  ) {
    return this.targetService.checkins(user.uid, parseInt(id));
  }

  // 新增目标
  @Post()
  async create(
    @CurrentUser() user: JwtPayload,
    @Body() createTargetDto: CreateTargetDto,
  ) {
    return this.targetService.create(user.uid, createTargetDto);
  }

  // 编辑目标
  @Put(':id')
  async update(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body() updateTargetDto: UpdateTargetDto,
  ) {
    return this.targetService.update(user.uid, parseInt(id), updateTargetDto);
  }

  // 删除目标
  @Delete(':id')
  async delete(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
  ) {
    return this.targetService.delete(user.uid, parseInt(id));
  }

  // 今日打卡记录接口
  @Post(':id/checkin')
  async checkin(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.targetService.checkin(user.uid, parseInt(id));
  }
}
