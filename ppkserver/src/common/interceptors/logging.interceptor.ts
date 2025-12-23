import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, tap } from 'rxjs';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const req = context.switchToHttp().getRequest();
    const { method, originalUrl, body } = req;
    const start = Date.now();

    console.log(`[REQ] ${method} ${originalUrl}`, 'body =', body);

    return next.handle().pipe(
      tap((data) => {
        const ms = Date.now() - start;
        console.log(`[RES] ${method} ${originalUrl} ${ms}ms`);
        console.log('[RES BODY]', data);
      }),
    );
  }
}
