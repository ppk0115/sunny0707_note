import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import {
  ValidationPipe,
  BadRequestException,
  Catch,
  ExceptionFilter,
  ArgumentsHost,
  HttpStatus,
  HttpException,
} from '@nestjs/common';
import * as express from 'express';
import { join } from 'path';
import { readFileSync } from 'fs';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  catch(exception: any, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = '服务器错误';
    let code = 5000;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();
      const errorMessage =
        typeof exceptionResponse === 'string'
          ? exceptionResponse
          : (exceptionResponse as { message?: string }).message || '';

      if (status === HttpStatus.BAD_REQUEST) {
        message = '请求参数错误';
        code = 4000;
      } else if (status === HttpStatus.CONFLICT) {
        message = errorMessage || '分类名已存在';
        code = 4002;
      } else if (status === HttpStatus.NOT_FOUND) {
        message = errorMessage || '分类不存在';
        code = 4004;
      }
    } else if (exception.message) {
      message = exception.message;
    }

    (response as any).status(status).json({
      code,
      msg: message,
      data: null,
    });
  }
}

async function bootstrap() {
  const httpsOptions = {
    key: readFileSync(join(process.cwd(), 'certs', '127.0.0.1-key.pem')),
    cert: readFileSync(join(process.cwd(), 'certs', '127.0.0.1.pem')),
  };

  const app = await NestFactory.create(AppModule, { httpsOptions });
  app.use('/uploads', express.static(join(process.cwd(), 'uploads')));
  app.useGlobalInterceptors(new LoggingInterceptor());
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      exceptionFactory: (errors) => new BadRequestException(errors),
    }),
  );

  app.useGlobalFilters(new GlobalExceptionFilter());

  await app.listen(process.env.PORT || 3000);
}

void bootstrap();
