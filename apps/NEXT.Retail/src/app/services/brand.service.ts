import { HttpContext } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Brand } from '../models/product/product-detail';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment.development';
import { PagingService_v2 } from '@next.client/shared';
import { ParamKey } from '../models/shared/param-key';

@Injectable({
  providedIn: 'root',
})
export class BrandService extends PagingService_v2<Brand, ParamKey> {
  constructor() {
    super(`${environment.apiUrl}/api/Brand/GetList`);
  }

  create(name: string, context?: HttpContext): Observable<Brand> {
    return this.http.post<Brand>(
      `${environment.apiUrl}/api/Brand/Add`,
      { name: name },
      { context }
    );
  }

  delete(brand: Brand, context?: HttpContext): Observable<unknown> {
    return this.http.delete<unknown>(`${environment.apiUrl}/api/Brand/Delete`, {
      params: { id: brand.id },
      context,
    });
  }

  update(
    id: number,
    body: { name: string },
    context?: HttpContext
  ): Observable<Brand> {
    return this.http.put<Brand>(
      `${environment.apiUrl}/api/Brand/Update`,
      { id, ...body },
      { context }
    );
  }
}
