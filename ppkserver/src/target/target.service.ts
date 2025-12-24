import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTargetDto } from './dto/create-target.dto';
import { UpdateTargetDto } from './dto/update-target.dto';

@Injectable()
export class TargetService {
  constructor(private readonly prisma: PrismaService) {}

  private parseOptionalInt(value: any) {
    if (value === '' || value === undefined || value === null) return null;
    const parsed = typeof value === 'string' ? parseInt(value, 10) : value;
    return Number.isNaN(parsed) ? null : parsed;
  }

  private parseOptionalDate(value: any) {
    if (!value) return null;
    if (value instanceof Date) return value;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  async list(userId: number, categoryId?: number, status?: number) {
    try {
      const where: any = {
        userId,
        ...(categoryId !== undefined && categoryId !== null && { categoryId }),
        ...(status !== undefined && status !== null && { status }),
      };

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(today.getDate() + 1);

      const targets = await this.prisma.target.findMany({
        where,
        orderBy: { createdAt: 'desc' },
      });

      const todayCheckins = await (this.prisma as any).checkinrecord.findMany({
        where: {
          userId,
          checkinDate: { gte: today, lt: tomorrow },
        },
        select: { targetId: true, times: true },
      });

      const todayMap = new Map<number, number>();
      for (const item of todayCheckins) {
        const prev = todayMap.get(item.targetId) || 0;
        todayMap.set(item.targetId, prev + (item.times || 0));
      }

      const data = targets.map((target) => ({
        ...target,
        todayCheckinTimes: todayMap.get(target.id) || 0,
      }));

      return { code: 0, msg: 'ok', data };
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

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(today.getDate() + 1);

      const todayCheckinTimes = (target.checkinrecord || []).reduce(
        (sum, record: any) => {
          const date = new Date(record.checkinDate);
          if (date >= today && date < tomorrow) {
            return sum + (record.times || 0);
          }
          return sum;
        },
        0,
      );

      const data = {
        ...target,
        todayCheckinTimes,
      };

      return { code: 0, msg: 'ok', data };
    } catch (error) {
      console.error('Target detail error:', error);
      return { code: 5000, msg: '服务器错误', data: null };
    }
  }

  async create(userId: number, dto: CreateTargetDto) {
    try {
      const now = new Date();
      const categoryId = this.parseOptionalInt((dto as any).categoryId);
      const startDate = this.parseOptionalDate((dto as any).startDate);
      const endDate = this.parseOptionalDate((dto as any).endDate);

      const target = await this.prisma.target.create({
        data: {
          userId,
          categoryId,
          title: dto.title,
          content: dto.content ?? null,

          // ✅ 这些字段要求你 DB 里确实存在（你 db pull 后 d.ts 已经包含它们）
          type: (dto as any).type ?? 'daily',
          weekdays: (dto as any).weekdays?.length ? (dto as any).weekdays.join(',') : null,
          startDate,
          endDate,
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
      const categoryId = this.parseOptionalInt((dto as any).categoryId);
      const startDate = this.parseOptionalDate((dto as any).startDate);
      const endDate = this.parseOptionalDate((dto as any).endDate);

      // ✅ 用 updateMany 避免依赖复合唯一键
      await this.prisma.target.updateMany({
        where: { id, userId },
        data: {
          categoryId: categoryId ?? exist.categoryId,
          title: dto.title ?? exist.title,
          content: dto.content ?? exist.content,

          type: (dto as any).type ?? exist.type,
          weekdays: (dto as any).weekdays
            ? (dto as any).weekdays.join(',')
            : exist.weekdays,
          startDate: startDate ?? exist.startDate,
          endDate: endDate ?? exist.endDate,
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

  async checkins(userId: number, targetId: number) {
    try {
      const target = await this.prisma.target.findFirst({
        where: { id: targetId, userId },
        select: { id: true },
      });

      if (!target) return { code: 4004, msg: '目标不存在', data: null };

      const checkins = await (this.prisma as any).checkinrecord.findMany({
        where: { userId, targetId },
        orderBy: { checkinDate: 'desc' },
      });

      return { code: 0, msg: 'ok', data: checkins };
    } catch (error) {
      console.error('Target checkins error:', error);
      return { code: 5000, msg: '服务器错误', data: null };
    }
  }
}
