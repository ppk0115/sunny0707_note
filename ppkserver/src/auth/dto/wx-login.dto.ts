import { IsNotEmpty, IsString } from 'class-validator';

export class WxLoginDto {
  @IsNotEmpty()
  @IsString()
  code: string;
}
