import { Injectable } from '@angular/core';
import { FinanceFund } from '../models/transaction/finance-fund';
import { HttpContext } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { environment } from '../../environments/environment.development';
import { PagingService_v2 } from '@next.client/shared';
import { ParamKey } from '../models/shared/param-key';

type UpdateRequestBody = {
  name: string;
  description?: string | null;
};

type CreateRequestBody = UpdateRequestBody & {
  initialFund: number;
};

@Injectable({
  providedIn: 'root',
})
export class FinanceFundService extends PagingService_v2<
  FinanceFund,
  ParamKey
> {
  constructor() {
    super(`${environment.apiUrl}/api/FinanceFund/GetList`);
  }

  fetchTotalValue(context?: HttpContext): Observable<{ amount: number }> {
    return this.http
      .get<number>(`${environment.apiUrl}/api/FinanceFund/GetTotal`, {
        context,
        params: this.httpParams(),
      })
      .pipe(map((response) => ({ amount: response })));
  }

  create(
    body: CreateRequestBody,
    context?: HttpContext
  ): Observable<FinanceFund> {
    return this.http.post<FinanceFund>(
      `${environment.apiUrl}/api/FinanceFund/Add`,
      body,
      { context }
    );
  }

  delete(id: number, context?: HttpContext): Observable<unknown> {
    return this.http.delete<unknown>(
      `${environment.apiUrl}/api/FinanceFund/Delete`,
      { params: { id }, context }
    );
  }

  update(
    id: number,
    body: UpdateRequestBody,
    context?: HttpContext
  ): Observable<FinanceFund> {
    return this.http.put<FinanceFund>(
      `${environment.apiUrl}/api/FinanceFund/Update`,
      { id, ...body },
      { context }
    );
  }
}
