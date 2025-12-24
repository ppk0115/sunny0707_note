import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UserService {
  constructor(private readonly prisma: PrismaService) {}

  async findMe(uid: number) {
    return this.prisma.user.findUnique({
      where: { id: uid },
      select: {
        id: true,
        openid: true,
        nickname: true,
        avatarUrl: true,
        createdAt: true,
      },
    });
  }

  async stats(uid: number) {
    const [notesCount, targetsCount, completedTargetsCount] = await Promise.all(
      [
        this.prisma.note.count({ where: { userId: uid } }),
        this.prisma.target.count({ where: { userId: uid } }),
        this.prisma.target.count({ where: { userId: uid, status: 1 } }),
      ],
    );

    return { notesCount, targetsCount, completedTargetsCount };
  }

  async updateMe(uid: number, dto: { nickname?: string; avatarUrl?: string }) {
    const now = new Date();
    return this.prisma.user.update({
      where: { id: uid },
      data: {
        ...(dto.nickname !== undefined && { nickname: dto.nickname }),
        ...(dto.avatarUrl !== undefined && { avatarUrl: dto.avatarUrl }),
        updatedAt: now,
      },
      select: {
        id: true,
        openid: true,
        nickname: true,
        avatarUrl: true,
        createdAt: true,
      },
    });
  }
}
