import { IsString, IsOptional, IsNumber, IsArray, IsNotEmpty } from 'class-validator';

export class CreateTargetDto {
  @IsString()
  @IsNotEmpty({ message: '标题不能为空' })
  title: string;

  @IsString()
  @IsOptional()
  content?: string;

  @IsOptional()
  categoryId?: number | null;

  @IsString()
  @IsNotEmpty({ message: '类型不能为空' })
  type: string; // daily/once/weekly

  @IsArray()
  @IsOptional()
  weekdays?: number[];

  @IsOptional()
  startDate?: Date;

  @IsOptional()
  endDate?: Date;

  @IsNumber()
  @IsNotEmpty({ message: '总次数不能为空' })
  totalTimes: number;
}
