import {
  Controller,
  Post,
  Body,
  Get,
  Put,
  Param,
  Delete,
  UseGuards,
  Query,
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { CategoryService } from './category.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import type { JwtPayload } from '../auth/jwt.strategy';

@Controller('api/v1/category')
@UseGuards(JwtAuthGuard)
export class CategoryController {
  constructor(private readonly categoryService: CategoryService) {}

  @Post()
  async create(
    @CurrentUser() user: JwtPayload,
    @Body() createCategoryDto: CreateCategoryDto,
  ) {
    try {
      const result = await this.categoryService.create(
        user.uid,
        createCategoryDto,
      );
      return { code: 0, msg: 'ok', data: result };
    } catch (error) {
      if (error instanceof ConflictException) {
        return { code: 4002, msg: '分类名已存在', data: null };
      }
      return { code: 5000, msg: '服务器错误', data: null };
    }
  }

  @Get()
  async findAll(@CurrentUser() user: JwtPayload, @Query('type') type: string) {
    if (!type) {
      return { code: 4001, msg: 'type is required', data: null };
    }

    try {
      const result = await this.categoryService.findAll(user.uid, type);
      return { code: 0, msg: 'ok', data: result };
    } catch (error) {
      return { code: 5000, msg: '服务器错误', data: null };
    }
  }

  @Put(':id')
  async update(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body() updateCategoryDto: UpdateCategoryDto,
  ) {
    if (!updateCategoryDto.type) {
      return { code: 4001, msg: 'type is required', data: null };
    }

    try {
      const result = await this.categoryService.update(
        user.uid,
        parseInt(id),
        updateCategoryDto.type,
        updateCategoryDto,
      );
      return { code: 0, msg: 'ok', data: result };
    } catch (error) {
      if (error instanceof NotFoundException) {
        return { code: 4004, msg: '分类不存在', data: null };
      }
      if (error instanceof ConflictException) {
        return { code: 4002, msg: '分类名已存在', data: null };
      }
      return { code: 5000, msg: '服务器错误', data: null };
    }
  }

  @Delete(':id')
  async remove(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Query('type') type: string,
  ) {
    if (!type) {
      return { code: 4001, msg: 'type is required', data: null };
    }

    try {
      const result = await this.categoryService.remove(
        user.uid,
        parseInt(id),
        type,
      );
      return { code: 0, msg: 'ok', data: result };
    } catch (error) {
      if (error instanceof NotFoundException) {
        return { code: 4004, msg: '分类不存在', data: null };
      }
      return { code: 5000, msg: '服务器错误', data: null };
    }
  }
}
