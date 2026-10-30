import { inject, Injectable } from '@angular/core';
import { CookieOptions, CookieService as Cookies } from 'ngx-cookie-service';

@Injectable({
  providedIn: 'root',
})
export class CookiesService {
  private readonly _cookiesService = inject(Cookies);

  setItem(
    key: string,
    value: any,
    options: CookieOptions = { path: '/' }
  ): void {
    this._cookiesService.set(
      key,
      JSON.stringify(value),
      options?.['expires'],
      options?.['path'],
      options?.['domain'],
      options?.['secure'],
      undefined,
      options?.['partitioned']
    );
  }

  getItem<T>(key: string): T | null {
    const storedValue = this._cookiesService.get(key);
    return storedValue ? (JSON.parse(storedValue) as T) : null;
  }

  removeItem(key: string, options: CookieOptions = { path: '/' }): void {
    this._cookiesService.delete(
      key,
      options?.['path'],
      options?.['domain'],
      options?.['secure'],
      undefined
    );
  }
}
