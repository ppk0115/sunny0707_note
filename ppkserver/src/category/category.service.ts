import {
  Injectable,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Injectable()
export class CategoryService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: number, createCategoryDto: CreateCategoryDto) {
    const now = new Date();
    try {
      return await this.prisma.category.create({
        data: {
          userId,
          type: createCategoryDto.type,
          name: createCategoryDto.name,
          sort: createCategoryDto.sort ?? 0,
          createdAt: now, // ✅ 补齐
          updatedAt: now, // ✅ 必填，补齐
        },
      });
    } catch (error) {
      const errorObj = error;

      // 检查 Prisma 唯一约束冲突错误
      // 处理 P2002 错误的多种可能格式
      if (
        // 标准 Prisma P2002 错误码
        (errorObj && errorObj.code === 'P2002') ||
        // 错误信息中包含 P2002
        (errorObj && errorObj.message && errorObj.message.includes('P2002')) ||
        // 错误信息中包含唯一约束相关关键词
        (errorObj &&
          errorObj.message &&
          (errorObj.message.includes('unique constraint') ||
            errorObj.message.includes('Duplicate entry'))) ||
        // 存在 meta.target（Prisma 唯一约束冲突特征）
        (errorObj && errorObj.meta && errorObj.meta.target)
      ) {
        throw new ConflictException('分类名已存在');
      }

      throw error;
    }
  }

  async findAll(userId: number, type: string) {
    return await this.prisma.category.findMany({
      where: {
        userId: userId,
        type: type,
      },
      orderBy: [{ sort: 'asc' }, { id: 'asc' }],
    });
  }

  async update(
    userId: number,
    id: number,
    type: string,
    updateCategoryDto: UpdateCategoryDto,
  ) {
    const category = await this.prisma.category.findUnique({
      where: {
        id: id,
        userId: userId,
        type: type,
      },
    });

    if (!category) {
      throw new NotFoundException('分类不存在');
    }

    try {
      return await this.prisma.category.update({
        where: {
          id: id,
          userId: userId,
          type: type,
        },
        data: {
          type: updateCategoryDto.type,
          name: updateCategoryDto.name,
          sort: updateCategoryDto.sort,
          updatedAt: new Date(),
        },
      });
    } catch (error) {
      const errorObj = error;

      // 检查 Prisma 唯一约束冲突错误
      if (
        // 标准 Prisma P2002 错误码
        (errorObj && errorObj.code === 'P2002') ||
        // 错误信息中包含 P2002
        (errorObj && errorObj.message && errorObj.message.includes('P2002')) ||
        // 错误信息中包含唯一约束相关关键词
        (errorObj &&
          errorObj.message &&
          (errorObj.message.includes('unique constraint') ||
            errorObj.message.includes('Duplicate entry'))) ||
        // 存在 meta.target（Prisma 唯一约束冲突特征）
        (errorObj && errorObj.meta && errorObj.meta.target)
      ) {
        throw new ConflictException('分类名已存在');
      }

      throw error;
    }
  }

  async remove(userId: number, id: number, type: string) {
    const category = await this.prisma.category.findUnique({
      where: {
        id: id,
        userId: userId,
        type: type,
      },
    });

    if (!category) {
      throw new NotFoundException('分类不存在');
    }

    await this.prisma.category.delete({
      where: {
        id: id,
        userId: userId,
        type: type,
      },
    });

    return true;
  }
}
