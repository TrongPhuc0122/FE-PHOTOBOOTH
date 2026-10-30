import { HttpEvent, HttpHandlerFn, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { finalize, Observable } from 'rxjs';
import { LoadingService } from '../services/loading.service';
import { SKIP_LOADING } from '../tokens';


/**
 * Global HTTP interceptor to show and hide a loading indicator.
 * 
 * - Displays a loader when an HTTP request starts.
 * - Hides the loader when the request completes, whether successful or failed.
 * - Respects the SKIP_LOADING context token to bypass showing the loader.
 */
export const loadingInterceptor: HttpInterceptorFn = (req: HttpRequest<any>, next: HttpHandlerFn): Observable<HttpEvent<any>> => {
  const loadingService = inject(LoadingService);

  if (req.context.get(SKIP_LOADING)) {
    return next(req);
  }

  loadingService.show();

  return next(req)
  .pipe(
    finalize(() => loadingService.hide())
  );
};
