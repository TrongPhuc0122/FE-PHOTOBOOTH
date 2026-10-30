import { Injectable } from '@angular/core';
import { DeliveryPartner } from '../models/partner/delivery-partner';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment.development';
import { PagingService_v2 } from '@next.client/shared';
import { ParamKey } from '../models/shared/param-key';
import { HttpContext } from '@angular/common/http';

@Injectable({
  providedIn: 'root',
})
export class DeliveryPartnerService extends PagingService_v2<
  DeliveryPartner,
  ParamKey
> {
  constructor() {
    super(`${environment.apiUrl}/api/DeliveryPartner/GetList`);
  }

  create(
    body: { name: string; description?: string | null },
    context?: HttpContext
  ): Observable<DeliveryPartner> {
    return this.http.post<DeliveryPartner>(
      `${environment.apiUrl}/api/DeliveryPartner/Add`,
      body,
      { context }
    );
  }

  delete(id: number, context?: HttpContext): Observable<unknown> {
    return this.http.delete<unknown>(
      `${environment.apiUrl}/api/DeliveryPartner/Delete`,
      { params: { id }, context }
    );
  }

  update(
    id: number,
    body: { name: string; description?: string | null },
    context?: HttpContext
  ): Observable<DeliveryPartner> {
    return this.http.put<DeliveryPartner>(
      `${environment.apiUrl}/api/DeliveryPartner/Update`,
      { id, ...body },
      { context }
    );
  }
}
