import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { PrismaService } from '../prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class AuthService {
  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async wxLogin(code: string) {
    // 打印登录日志
    console.log(`[AUTH] wxCode = ${code}`);

    const appid = this.config.get<string>('WX_APPID');
    const secret = this.config.get<string>('WX_SECRET');

    if (!appid || !secret) {
      return {
        code: 4000,
        msg: '缺少 WX_APPID/WX_SECRET，请检查 .env',
        data: null,
      };
    }

    const url = 'https://api.weixin.qq.com/sns/jscode2session';
    const { data } = await axios.get(url, {
      params: {
        appid,
        secret,
        js_code: code,
        grant_type: 'authorization_code',
      },
      timeout: 10000,
    });

    // 检查微信返回的错误码
    if (data.errcode) {
      console.error(`[AUTH] 微信登录失败: ${data.errmsg}`, data);
      return { code: 4001, msg: '微信登录失败', data };
    }

    if (!data || !data.openid) {
      console.error(`[AUTH] 微信登录失败: 未获取到 openid`, data);
      return { code: 4001, msg: '微信登录失败', data };
    }

    // 打印 openid
    console.log(`[AUTH] openid = ${data.openid}`);

const now = new Date();

const user = await this.prisma.user.upsert({
  where: { openid: data.openid },
  update: {
    nickname: data.nickname ?? null,
    avatarUrl: data.avatarUrl ?? null,
    gender: data.gender ?? null,
    updatedAt: now, // ✅ 必填，补上
  },
  create: {
    openid: data.openid,
    nickname: data.nickname ?? null,
    avatarUrl: data.avatarUrl ?? null,
    gender: data.gender ?? null,
    createdAt: now, // ✅ 建议一起补齐（你库里大概率也是必填）
    updatedAt: now, // ✅ 必填
  },
});

    // 打印用户信息
    console.log(`[AUTH] user = {id: ${user.id}, openid: ${user.openid}}`);

    const expiresIn = Number(this.config.get('JWT_EXPIRES_IN') || 604800);

    const access_token = await this.jwt.signAsync(
      { uid: user.id, openid: user.openid },
      { expiresIn },
    );

    return { code: 0, msg: 'ok', data: { access_token, user } };
  }
}
