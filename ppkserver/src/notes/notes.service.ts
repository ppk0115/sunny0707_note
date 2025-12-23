import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateNoteDto } from './dto/create-note.dto';
import { UpdateNoteDto } from './dto/update-note.dto';

export interface NoteListParams {
  userId: number;
  categoryId?: number;
}

@Injectable()
export class NotesService {
  constructor(private readonly prisma: PrismaService) {}

  async list({ userId, categoryId }: NoteListParams) {
    try {
      const where = {
        userId,
        ...(categoryId && { categoryId }),
      };

      const notes = await this.prisma.note.findMany({
        where,
        orderBy: { createTime: 'desc' },
      });

      return { code: 0, msg: 'ok', data: notes };
    } catch (error) {
      console.error('Notes list error:', error);
      return { code: 5000, msg: '服务器错误', data: null };
    }
  }

  async create(userId: number, dto: CreateNoteDto) {
    const now = new Date();
    const note = await this.prisma.note.create({
      data: {
        userId,
        categoryId: dto.categoryId || null,
        title: dto.title,
        content: dto.content || '',
        createTime: now, // ✅ 你表里字段叫 createTime
    updateTime: now, // ✅ 必填，补齐
      },
    });

    return { code: 0, msg: 'ok', data: note };
  }

  async update(userId: number, id: number, updateNoteDto: UpdateNoteDto) {
    try {
      const note = await this.prisma.note.findUnique({
        where: { id, userId },
      });

      if (!note) {
        return { code: 4004, msg: '笔记不存在', data: null };
      }

      const now = new Date();
      const updatedNote = await this.prisma.note.update({
        where: { id, userId },
        data: {
          categoryId: updateNoteDto.categoryId,
          title: updateNoteDto.title,
          content: updateNoteDto.content,
          updateTime: now, // ✅ 必填，补齐
        },
      });

      return { code: 0, msg: 'ok', data: updatedNote };
    } catch (error) {
      console.error('Notes update error:', error);
      return { code: 5000, msg: '服务器错误', data: null };
    }
  }

  async delete(userId: number, id: number) {
    try {
      const note = await this.prisma.note.findUnique({
        where: { id, userId },
      });

      if (!note) {
        return { code: 4004, msg: '笔记不存在', data: null };
      }

      await this.prisma.note.delete({
        where: { id, userId },
      });

      return { code: 0, msg: 'ok', data: true };
    } catch (error) {
      console.error('Notes delete error:', error);
      return { code: 5000, msg: '服务器错误', data: null };
    }
  }

  async detail(userId: number, noteId: number) {
    try {
      const note = await this.prisma.note.findFirst({
        where: { id: noteId, userId },
      });

      if (!note) {
        return { code: 4004, msg: '笔记不存在', data: null };
      }
      console.log('note detail result = ', note);
      return { code: 0, msg: 'ok', data: note };
    } catch (error) {
      console.error('Notes detail error:', error);
      return { code: 5000, msg: '服务器错误', data: null };
    }
  }
}
