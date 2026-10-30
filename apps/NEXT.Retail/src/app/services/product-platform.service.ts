import { Injectable } from '@angular/core';
import { ProductPlatform } from '../models/online-sales/product-platform';
import { HttpContext } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment.development';
import { PagingService_v2 } from '@next.client/shared';
import { ParamKey } from '../models/shared/param-key';

@Injectable({
  providedIn: 'root',
})
export class ProductPlatformService extends PagingService_v2<
  ProductPlatform,
  ParamKey
> {
  constructor() {
    super(`${environment.apiUrl}/api/Product/GetPlatformProducts`);
  }

  fetchQuantity(context?: HttpContext): Observable<{
    total: number;
    linked: number;
    unlinked: number;
  }> {
    return this.http.get<{
      total: number;
      linked: number;
      unlinked: number;
    }>(`${environment.apiUrl}/api/Product/GetTotal`, {
      params: this.httpParams(),
      context,
    });
  }

  updateSyncOption(
    body: {
      platformProductIds: number[];
      isSynced: boolean;
    },
    context?: HttpContext
  ): Observable<unknown> {
    return this.http.put<unknown>(
      `${environment.apiUrl}/api/Product/UpdateSyncOption`,
      body,
      { context }
    );
  }

  syncQuantity(
    platformProductIds: number[],
    context?: HttpContext
  ): Observable<unknown> {
    return this.http.put<unknown>(
      `${environment.apiUrl}/api/Product/SyncQuantity`,
      platformProductIds,
      { context }
    );
  }
}
