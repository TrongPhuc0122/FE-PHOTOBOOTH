import { Injectable } from '@angular/core';
import { Category } from '../models/product/product-detail';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment.development';
import { PagingService_v2 } from '@next.client/shared';
import { ParamKey } from '../models/shared/param-key';
import { HttpContext } from '@angular/common/http';

@Injectable({
  providedIn: 'root',
})
export class CategoryService extends PagingService_v2<Category, ParamKey> {
  constructor() {
    super(`${environment.apiUrl}/api/Category/GetList`);
  }

  create(
    body: {
      name: string;
      parentId: number | undefined;
    },
    context?: HttpContext
  ): Observable<Category> {
    return this.http.post<Category>(
      `${environment.apiUrl}/api/Category/Add`,
      body,
      { context }
    );
  }

  delete(id: number, context?: HttpContext): Observable<unknown> {
    return this.http.delete<unknown>(
      `${environment.apiUrl}/api/Category/Delete`,
      { params: { id }, context }
    );
  }

  update(
    id: number,
    body: { name: string; parentId?: number },
    context?: HttpContext
  ): Observable<Category> {
    return this.http.put<Category>(
      `${environment.apiUrl}/api/Category/Update`,
      { id, ...body },
      { context }
    );
  }
}
