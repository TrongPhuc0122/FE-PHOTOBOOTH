import { HttpClient, HttpContext } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { PageResult } from '@next.client/shared';
import { environment } from '../../environments/environment.development';
import { Payment, PaymentStatus } from '../models/phototak/payment';
import { ListQuery, toHttpParams, toPageResult } from './account.service';

export type PaymentQuery = ListQuery & { status?: PaymentStatus; boothId?: string };

/** GET /api/Payment — danh sách giao dịch thanh toán QR của các booth. */
@Injectable({ providedIn: 'root' })
export class PhototakPaymentService {
  private readonly _http = inject(HttpClient);

  list(query: PaymentQuery, context?: HttpContext): Observable<PageResult<Payment>> {
    return this._http
      .get<any>(`${environment.apiUrl}/api/Payment`, { params: toHttpParams(query), context })
      .pipe(map((raw) => toPageResult<Payment>(raw)));
  }
}
