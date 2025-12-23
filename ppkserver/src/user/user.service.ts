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
}
