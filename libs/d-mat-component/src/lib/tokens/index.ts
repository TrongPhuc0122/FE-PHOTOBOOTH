import { HttpContextToken } from '@angular/common/http';
import { InjectionToken } from '@angular/core';

/**
 * `SKIP_LOADING` is an `HttpContextToken` used in conjunction with the `loadingInterceptor`.
 *
 * If set to `true` in an HTTP request's context, it prevents the global loading spinner
 * (managed by `LoadingService` and triggered by `loadingInterceptor`) from being shown.
 *
 * Example usage:
 * ```ts
 * this.http.get('/api/data', {
 *   context: new HttpContext().set(SKIP_LOADING, true)
 * });
 * ```
 */
export const SKIP_LOADING = new HttpContextToken<boolean>(() => false);

/**
 * Interface representing a single validation rule used by `ValidationMessagesComponent`.
 *
 * - `error`: The name of the validation error (e.g., 'required', 'minlength').
 * - `pattern`: A regex pattern to match against the error key.
 * - `errorMessage`: The message to display when the validation rule is violated.
 *
 * Either `error` or `pattern` should be provided, but not both.
 */
export interface ValidationToken {
  error?: string;
  pattern?: RegExp;
  errorMessage: string;
}

/**
 * `VALIDATION_MESSAGES` is an `InjectionToken` used to provide an array of `ValidationToken` objects.
 *
 * These custom validation messages are consumed by the `ValidationMessagesComponent` to display
 * user-friendly messages for form control errors.
 *
 * This allows central management and reuse of validation messages across the application.
 */
export const VALIDATION_MESSAGES = new InjectionToken<ValidationToken[]>(
  'VALIDATION_MESSAGES'
);
