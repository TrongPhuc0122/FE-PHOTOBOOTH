import { Injectable, signal } from '@angular/core';

/**
 * A global loading service that tracks ongoing HTTP requests
 * and notifies listeners about loading state changes.
 *
 * This service is typically used with a `LoadingInterceptor` to display
 * a global loading spinner whenever HTTP requests are in progress.
 */
@Injectable({
  providedIn: 'root'
})
export class LoadingService {
  readonly loading = signal(0);

  show() {
    this.loading.set(this.loading() + 1);
  }

  hide() {
    this.loading.set(this.loading() - 1);
  }
}
