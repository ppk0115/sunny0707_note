import {
  Body,
  Controller,
  Get,
  Post,
  Put,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { mkdirSync } from 'fs';
import type { Express } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import type { JwtPayload } from '../auth/jwt.strategy';
import { UserService } from './user.service';
import { UpdateUserDto } from './dto/update-user.dto';

@Controller('/api/v1/user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @UseGuards(JwtAuthGuard)
  @Get('me')
  async me(@CurrentUser() u: JwtPayload) {
    const user = await this.userService.findMe(u.uid);
    return { code: 0, msg: 'ok', data: user };
  }

  @UseGuards(JwtAuthGuard)
  @Get('stats')
  async stats(@CurrentUser() u: JwtPayload) {
    const data = await this.userService.stats(u.uid);
    return { code: 0, msg: 'ok', data };
  }

  @UseGuards(JwtAuthGuard)
  @Put('me')
  async updateMe(@CurrentUser() u: JwtPayload, @Body() dto: UpdateUserDto) {
    const user = await this.userService.updateMe(u.uid, dto);
    return { code: 0, msg: 'ok', data: user };
  }

  @UseGuards(JwtAuthGuard)
  @Post('avatar')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: (req, file, cb) => {
          const uploadPath = join(process.cwd(), 'uploads');
          mkdirSync(uploadPath, { recursive: true });
          cb(null, uploadPath);
        },
        filename: (req, file, cb) => {
          const ext = extname(file.originalname || '').toLowerCase();
          const safeExt = ext || '.png';
          const name = `avatar_${Date.now()}_${Math.random()
            .toString(36)
            .slice(2, 8)}${safeExt}`;
          cb(null, name);
        },
      }),
      fileFilter: (req, file, cb) => {
        const allowed = ['image/jpeg', 'image/png', 'image/webp'];
        if (allowed.includes(file.mimetype)) {
          cb(null, true);
        } else {
          cb(new Error('仅支持上传 jpg/png/webp 格式图片'), false);
        }
      },
      limits: { fileSize: 2 * 1024 * 1024 },
    }),
  )
  async uploadAvatar(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      return { code: 4000, msg: '未上传文件', data: null };
    }

    const urlPath = `/uploads/${file.filename}`;
    return { code: 0, msg: 'ok', data: { avatarUrl: urlPath } };
  }
}
