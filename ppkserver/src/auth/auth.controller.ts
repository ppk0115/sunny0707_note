import { Body, Controller, Post } from '@nestjs/common';
import { AuthService } from './auth.service';
import { WxLoginDto } from './dto/wx-login.dto';

@Controller('/api/v1/auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('wxLogin')
  wxLogin(@Body() dto: WxLoginDto) {
    return this.authService.wxLogin(dto.code);
  }
}
