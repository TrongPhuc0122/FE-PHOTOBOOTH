import { Component, inject } from '@angular/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { LoadingService } from '../../services/loading.service';

/**
 * A global spinner component that shows a loading indicator while API requests are in progress.
 *
 * `d-spinner` listens to a shared loading signal provided by `LoadingService`, which is automatically
 * updated by the `loadingInterceptor` during HTTP requests. The spinner is visible whenever there is at
 * least one pending request.
 *
 * This component is typically placed once at the root of the application (e.g., `AppComponent`) to
 * display a loading indicator during navigation or API calls.
 *
 * Requires:
 * - `LoadingService`: A shared service that manages a `loading` signal.
 * - `loadingInterceptor`: An HTTP interceptor that automatically calls `LoadingService.show()` when
 *    a request starts and `LoadingService.hide()` when it completes.
 *
 * Example usage:
 * ```html
 * <!-- app.component.html -->
 * <d-spinner></d-spinner>
 * <router-outlet></router-outlet>
 * ```
 *
 * Setup:
 * - Add `LoadingService` to the providers in your app module (if not already provided in root).
 * - Register `loadingInterceptor` in the `HTTP_INTERCEPTORS` chain.
 *
 * Example configuration:
 * ```ts
 * import { provideHttpClient, withInterceptors } from '@angular/common/http';
 * import { loadingInterceptor } from '@duycaotu/d-mat-component';

 * provideHttpClient(
 *    withFetch(),
 *    withInterceptors([loadingInterceptor,...])
 *  ),
 * ```
 */
@Component({
  selector: 'd-spinner',
  imports: [MatProgressSpinnerModule],
  template: `
    @if (!!loading()) {
    <div
      class="absolute h-full w-full flex justify-center items-center top-0 left-0 bg-black/50 z-[9999] cursor-wait"
    >
      <mat-spinner [diameter]="50"></mat-spinner>
    </div>
    }
  `,
})
export class SpinnerComponent {
  private readonly _loadingService = inject(LoadingService);
  protected readonly loading = this._loadingService.loading;
}
