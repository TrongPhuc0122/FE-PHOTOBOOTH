import { HttpResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { addSeconds } from 'date-fns';

@Injectable({
  providedIn: 'root',
})
export class CacheResolverService {
  private readonly _cache = new Map<
    string,
    [Date | null, HttpResponse<unknown>]
  >();

  set(
    key: string,
    value: HttpResponse<unknown>,
    timeToLive: number | null = null
  ) {
    if (timeToLive) {
      let expiresIn = new Date();
      expiresIn = addSeconds(expiresIn, timeToLive);
      this._cache.set(key, [expiresIn, value]);
    } else {
      this._cache.set(key, [null, value]);
    }
  }

  get(key: string) {
    const tuple = this._cache.get(key);

    if (!tuple) return null;

    const expiresIn = tuple[0];
    const httpSavedResponse = tuple[1];
    const now = new Date();

    if (expiresIn && expiresIn.getTime() < now.getTime()) {
      this._cache.delete(key);
      return null;
    }

    return httpSavedResponse;
  }
}
