import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { PageResult } from '@next.client/shared';
import { environment } from '../../environments/environment.development';
import { Account, CreateAccount } from '../models/account/account';

export type ListQuery = {
  index: number;
  pageSize: number;
  search?: string;
  sortBy?: string;
  sortDirection?: string;
};

/** Chuyển PagedResult của backend ({ items, ... }) sang PageResult ({ data, ... }) của FE. */
export const toPageResult = <T>(raw: any): PageResult<T> => ({
  data: raw?.items ?? [],
  index: raw?.index ?? 0,
  pageSize: raw?.pageSize ?? 0,
  totalCount: raw?.totalCount ?? 0,
  totalPages: raw?.totalPages ?? 0,
});

export const toHttpParams = (query: Record<string, unknown>): HttpParams =>
  Object.entries(query).reduce(
    (params, [key, value]) =>
      value === undefined || value === null || value === '' ? params : params.set(key, String(value)),
    new HttpParams()
  );

/** Quản lý tài khoản: /api/Accounts (cần quyền user.read / user.write / user.delete ở backend). */
@Injectable({ providedIn: 'root' })
export class AccountService {
  private readonly _http = inject(HttpClient);

  private get url() {
    return `${environment.apiUrl}/api/Accounts`;
  }

  list(query: ListQuery, context?: HttpContext): Observable<PageResult<Account>> {
    return this._http
      .get<any>(this.url, { params: toHttpParams(query), context })
      .pipe(map((raw) => toPageResult<Account>(raw)));
  }

  create(body: CreateAccount, context?: HttpContext): Observable<Account> {
    return this._http.post<Account>(this.url, body, { context });
  }

  delete(id: string, context?: HttpContext): Observable<unknown> {
    return this._http.delete(`${this.url}/${encodeURIComponent(id)}`, { context });
  }
}
