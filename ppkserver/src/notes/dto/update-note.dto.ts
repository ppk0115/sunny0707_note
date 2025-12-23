import { IsOptional, IsString, IsNumber } from 'class-validator';

export class UpdateNoteDto {
  @IsOptional()
  @IsNumber()
  categoryId?: number;

  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  content?: string;
}
