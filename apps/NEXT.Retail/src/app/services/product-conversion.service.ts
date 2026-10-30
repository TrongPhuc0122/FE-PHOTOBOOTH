import { Injectable } from '@angular/core';
import { PagingService_v2 } from '@next.client/shared';
import { ParamKey } from '../models/shared/param-key';
import { ProductConversion } from '../models/product/product-conversion';
import { environment } from '../../environments/environment.development';
import { HttpContext } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class ProductConversionService extends PagingService_v2<
  ProductConversion,
  ParamKey
> {
  constructor() {
    super(`${environment.apiUrl}/api/TransferProductVoucher/GetList`);
  }

  fetchById(id: number, context?: HttpContext): Observable<ProductConversion> {
    return this.http.get<ProductConversion>(
      `${environment.apiUrl}/api/TransferProductVoucher/Get/${id}`,
      { context }
    );
  }

  create(
    body: {
      note?: string | null;
      products: {
        productId: number;
        quantity: number;
        unitCost: number;
      }[];
    },
    context?: HttpContext
  ): Observable<ProductConversion> {
    return this.http.post<ProductConversion>(
      `${environment.apiUrl}/api/TransferProductVoucher/add`,
      body,
      { context }
    );
  }

  cancel(id: number, context?: HttpContext): Observable<unknown> {
    return this.http.post<unknown>(
      `${environment.apiUrl}/api/Cancel/${id}`,
      {},
      { context }
    );
  }
}
