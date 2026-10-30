import {
  HttpEvent,
  HttpHandlerFn,
  HttpInterceptorFn,
  HttpRequest,
  HttpResponse,
} from '@angular/common/http';
import { Observable, of, tap } from 'rxjs';
import { inject } from '@angular/core';
import { CacheResolverService } from '../services/cache-resolver.service';
import { CACHE_EXPIRY, ENABLE_CACHE } from '../tokens';

export const cacheInterceptor: HttpInterceptorFn = (req, next) => {
  const cacheResolver = inject(CacheResolverService);

  if (req.method !== 'GET') {
    return next(req);
  }

  if (!req.context.get(ENABLE_CACHE)) {
    return sendRequest(req, next);
  }

  const cachedResponse = cacheResolver.get(req.urlWithParams);

  return cachedResponse ? of(cachedResponse) : sendRequest(req, next);
};

const sendRequest = (
  req: HttpRequest<any>,
  next: HttpHandlerFn
): Observable<HttpEvent<any>> => {
  const cacheResolver = inject(CacheResolverService);
  const expiry = req.context.get(CACHE_EXPIRY);

  return next(req).pipe(
    tap((event) => {
      if (event instanceof HttpResponse) {
        cacheResolver.set(req.urlWithParams, event, expiry);
      }
    })
  );
};
