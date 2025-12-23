import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTargetDto } from './dto/create-target.dto';
import { UpdateTargetDto } from './dto/update-target.dto';

@Injectable()
export class TargetService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: number, categoryId?: number, status?: number) {
    try {
      const where: any = {
        userId,
        ...(categoryId !== undefined && categoryId !== null && { categoryId }),
        ...(status !== undefined && status !== null && { status }),
      };

      const targets = await this.prisma.target.findMany({
        where,
        orderBy: { createdAt: 'desc' },
      });

      return { code: 0, msg: 'ok', data: targets };
    } catch (error) {
      console.error('Target list error:', error);
      return { code: 5000, msg: '服务器错误', data: null };
    }
  }

  async detail(userId: number, id: number) {
    try {
      const target = await this.prisma.target.findFirst({
        where: { id, userId },
        include: {
          // ✅ 按你 db pull 后的 schema：关系名是 checkinrecord（小写）
          checkinrecord: {
            orderBy: { checkinDate: 'desc' },
          },
        },
      });

      if (!target) return { code: 4004, msg: '目标不存在', data: null };
      return { code: 0, msg: 'ok', data: target };
    } catch (error) {
      console.error('Target detail error:', error);
      return { code: 5000, msg: '服务器错误', data: null };
    }
  }

  async create(userId: number, dto: CreateTargetDto) {
    try {
      const now = new Date();

      const target = await this.prisma.target.create({
        data: {
          userId,
          categoryId: dto.categoryId ?? null,
          title: dto.title,
          content: dto.content ?? null,

          // ✅ 这些字段要求你 DB 里确实存在（你 db pull 后 d.ts 已经包含它们）
          type: (dto as any).type ?? 'daily',
          weekdays: (dto as any).weekdays?.length ? (dto as any).weekdays.join(',') : null,
          startDate: (dto as any).startDate ?? null,
          endDate: (dto as any).endDate ?? null,
          totalTimes: (dto as any).totalTimes ?? 1,
          completedTimes: 0,

          status: (dto as any).status ?? 0,

          // ✅ 避免你之前“updatedAt 必填”的 TS 报错（无论 DB 有没有默认都能过）
          createdAt: now,
          updatedAt: now,
        } as any,
      });

      return { code: 0, msg: 'ok', data: target };
    } catch (error) {
      console.error('Target create error:', error);
      return { code: 5000, msg: '服务器错误', data: null };
    }
  }

  async update(userId: number, id: number, dto: UpdateTargetDto) {
    try {
      const exist: any = await this.prisma.target.findFirst({
        where: { id, userId },
      });
      if (!exist) return { code: 4004, msg: '目标不存在', data: null };

      const now = new Date();

      // ✅ 用 updateMany 避免依赖复合唯一键
      await this.prisma.target.updateMany({
        where: { id, userId },
        data: {
          categoryId: dto.categoryId ?? exist.categoryId,
          title: dto.title ?? exist.title,
          content: dto.content ?? exist.content,

          type: (dto as any).type ?? exist.type,
          weekdays: (dto as any).weekdays
            ? (dto as any).weekdays.join(',')
            : exist.weekdays,
          startDate: (dto as any).startDate ?? exist.startDate,
          endDate: (dto as any).endDate ?? exist.endDate,
          totalTimes: (dto as any).totalTimes ?? exist.totalTimes,
          status: (dto as any).status ?? exist.status,

          // ✅ 同样补齐
          updatedAt: now,
        } as any,
      });

      const updated = await this.prisma.target.findFirst({ where: { id, userId } });
      return { code: 0, msg: 'ok', data: updated };
    } catch (error) {
      console.error('Target update error:', error);
      return { code: 5000, msg: '服务器错误', data: null };
    }
  }

  async delete(userId: number, id: number) {
    try {
      const exist = await this.prisma.target.findFirst({
        where: { id, userId },
      });
      if (!exist) return { code: 4004, msg: '目标不存在', data: null };

      await this.prisma.target.deleteMany({
        where: { id, userId },
      });

      return { code: 0, msg: 'ok', data: true };
    } catch (error) {
      console.error('Target delete error:', error);
      return { code: 5000, msg: '服务器错误', data: null };
    }
  }

  async checkin(userId: number, targetId: number) {
    try {
      const target: any = await this.prisma.target.findFirst({
        where: { id: targetId, userId },
      });
      if (!target) return { code: 4004, msg: '目标不存在', data: null };

      // 今日区间 [today, tomorrow)
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(today.getDate() + 1);

      // ✅ 注意：你的 model 名是 checkinrecord（小写），delegate 也必须是 checkinrecord
      const existing: any = await (this.prisma as any).checkinrecord.findFirst({
        where: {
          userId,
          targetId,
          checkinDate: { gte: today, lt: tomorrow },
        },
      });

      const now = new Date();

      let checkin: any;
      if (existing) {
        checkin = await (this.prisma as any).checkinrecord.update({
          where: { id: existing.id },
          data: {
            // ✅ 用 increment，彻底规避你遇到的 “times 不在类型中”
            times: { increment: 1 },
            updatedAt: now,
          },
        });
      } else {
        checkin = await (this.prisma as any).checkinrecord.create({
          data: {
            userId,
            targetId,
            checkinDate: today,
            times: 1,
            createdAt: now,
            updatedAt: now,
          },
        });
      }

      // 统计总打卡次数（所有日期累加）
      const agg: any = await (this.prisma as any).checkinrecord.aggregate({
        _sum: { times: true },
        where: { userId, targetId },
      });

      const completedTimes = agg?._sum?.times ?? 0;
      const totalTimes = target.totalTimes ?? 1;
      const newStatus = completedTimes >= totalTimes ? 1 : (target.status ?? 0);

      await this.prisma.target.updateMany({
        where: { id: targetId, userId },
        data: {
          completedTimes,
          status: newStatus,
          updatedAt: now,
        } as any,
      });

      const updatedTarget = await this.prisma.target.findFirst({
        where: { id: targetId, userId },
      });

      return { code: 0, msg: 'ok', data: { checkin, target: updatedTarget } };
    } catch (error) {
      console.error('Target checkin error:', error);
      return { code: 5000, msg: '服务器错误', data: null };
    }
  }
}
