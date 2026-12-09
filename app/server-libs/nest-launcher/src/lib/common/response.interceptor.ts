import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  StreamableFile,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

import type { ResponseType } from '../types/shared.types.js';
import type { Response } from 'express';

@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<
  T,
  ResponseType<T>
> {
  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<ResponseType<T>> {
    const request = context.switchToHttp().getRequest();
    const response = context.switchToHttp().getResponse<Response>();
    const startedAt = Date.now();

    return next.handle().pipe(
      map((data) => {
        if (data instanceof StreamableFile || response.headersSent) {
          return data as ResponseType<T>;
        }

        return {
          status: 'success',
          date: new Date().toLocaleDateString(),
          time: new Date().toLocaleTimeString(),
          path: request.url,
          data,
          duration: `${Date.now() - startedAt}ms`,
        };
      }),
    );
  }
}
