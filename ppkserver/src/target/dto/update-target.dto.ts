import { IsString, IsOptional, IsNumber, IsArray } from 'class-validator';

export class UpdateTargetDto {
  @IsString()
  @IsOptional()
  title?: string;

  @IsString()
  @IsOptional()
  content?: string;

  @IsOptional()
  categoryId?: number | null;

  @IsString()
  @IsOptional()
  type?: string; // daily/once/weekly

  @IsArray()
  @IsOptional()
  weekdays?: number[];

  @IsOptional()
  startDate?: Date;

  @IsOptional()
  endDate?: Date;

  @IsNumber()
  @IsOptional()
  totalTimes?: number;

  @IsNumber()
  @IsOptional()
  status?: number;
}
