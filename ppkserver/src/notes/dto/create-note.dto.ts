import { IsOptional, IsString, IsNotEmpty } from 'class-validator';

export class CreateNoteDto {
  @IsOptional()
  categoryId?: number | null;

  @IsString()
  @IsNotEmpty({ message: '标题不能为空' })
  title: string;

  @IsString()
  @IsOptional()
  content?: string;
}