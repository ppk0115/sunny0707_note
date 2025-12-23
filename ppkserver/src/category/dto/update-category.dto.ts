import { IsNotEmpty, IsString, IsNumber, IsOptional } from 'class-validator';

export class UpdateCategoryDto {
  @IsNotEmpty()
  @IsString()
  type: string;

  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsNumber()
  sort?: number;
}
