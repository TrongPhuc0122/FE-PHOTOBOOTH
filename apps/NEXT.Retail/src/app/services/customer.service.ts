import { inject, Injectable, LOCALE_ID } from '@angular/core';
import {
  Customer,
  CustomerStatus,
  CustomerStatusTrans,
} from '../models/partner/customer';
import { HttpContext } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { Invoice } from '../models/transaction/invoice';
import { environment } from '../../environments/environment.development';
import {
  ENABLE_ERROR_ALERT,
  exportExcel,
  PageResult,
  PagingService_v2,
} from '@next.client/shared';
import { ParamKey } from '../models/shared/param-key';
import { DNotification, DNotificationType } from '@next.client/d-mat-kit';
import { format } from 'date-fns';

type UpdateRequestBody = {
  name: string;
  code?: string | null;
  status: CustomerStatus;
  address?: string | null;
  phoneNumber?: string | null;
  email?: string | null;
  note?: string | null;
};

type CreateRequestBody = UpdateRequestBody & {
  debt: number;
};

@Injectable({
  providedIn: 'root',
})
export class CustomerService extends PagingService_v2<Customer, ParamKey> {
  private readonly _notification = inject(DNotification);
  private _localeId = inject(LOCALE_ID);

  constructor() {
    super(`${environment.apiUrl}/api/Customer/GetList`);
  }

  exportExcel(): void {
    const params = this.httpParams()
      .set(ParamKey.PageIndex, 0)
      .set(ParamKey.PageSize, 999999);

    this.http
      .get<PageResult<Customer>>(this.fetchUrl, {
        params,
        context: new HttpContext().set(ENABLE_ERROR_ALERT, false),
      })
      .subscribe({
        error: (_) =>
          this._notification.notify({
            type: DNotificationType.Error,
            message: $localize`:@@shared.message.exportExcel:Xuất dữ liệu ra file Excel thất bại. Vui lòng liên hệ quản trị viên để được hỗ trợ`,
          }),
        next: (pageResult) => {
          const data = pageResult.data.map((customer) => ({
            [$localize`:@@customer.label.code:Mã khách hàng`]: {
              text: customer.code,
              hyperlink: `${window.location.origin}${
                environment.production ? `/${this._localeId}` : ''
              }/partner/customer/${customer.code}`,
            },
            [$localize`:@@customer.label.name:Tên khách hàng`]: customer.name,
            [$localize`:@@shared.label.phoneNumber:Điện thoại`]:
              customer.phoneNumber || '',
            Email: customer.email || '',
            [$localize`:@@shared.label.address:Địa chỉ`]:
              customer.address || '',
            [$localize`:@@shared.label.createdTime:Thời gian tạo`]: new Date(
              customer.createdTime
            ),
            [$localize`:@@shared.label.debt:Nợ`]: customer.debt || 0,
            [$localize`:@@customer.label.revenue:Tổng bán`]:
              customer.revenue || 0,
            [$localize`:@@shared.label.status:Trạng thái`]:
              CustomerStatusTrans[customer.status],
          }));

          const fileName =
            $localize`:@@shared.label.customer:Khách hàng` +
            `_${format(new Date(), 'dd-MM-yyyy_HHmmss')}`;

          exportExcel(data, fileName, {
            filterButtons: Array.from({ length: 9 }).map(
              (_, index) => index === 8
            ),
          });
        },
      });
  }

  fetchTotalValue(context?: HttpContext): Observable<{
    debt: number;
    revenue: number;
  }> {
    return this.http
      .get<{
        totalDebt: number;
        totalRevenue: number;
      }>(`${environment.apiUrl}/api/Customer/GetTotal`, {
        context,
        params: this.httpParams(),
      })
      .pipe(
        map(({ totalDebt, totalRevenue }) => ({
          debt: totalDebt,
          revenue: totalRevenue,
        }))
      );
  }

  create(body: CreateRequestBody, context?: HttpContext): Observable<Customer> {
    return this.http.post<Customer>(
      `${environment.apiUrl}/api/Customer/Add`,
      body,
      { context }
    );
  }

  delete(id: number, context?: HttpContext): Observable<unknown> {
    return this.http.delete<unknown>(
      `${environment.apiUrl}/api/Customer/Delete`,
      { params: { id }, context }
    );
  }

  update(
    id: number,
    body: UpdateRequestBody,
    context?: HttpContext
  ): Observable<Customer> {
    return this.http.put<Customer>(
      `${environment.apiUrl}/api/Customer/Update`,
      { id, ...body },
      { context }
    );
  }

  deactivate(id: number, context?: HttpContext): Observable<unknown> {
    return this.http.put<unknown>(
      `${environment.apiUrl}/api/Customer/Deactivate`,
      {},
      { params: { id }, context }
    );
  }
}

@Injectable({
  providedIn: 'root',
})
export class CustomerInvoiceService extends PagingService_v2<
  Invoice,
  ParamKey
> {
  constructor() {
    super(`${environment.apiUrl}/api/Customer/GetInvoices`);
  }
}

@Injectable({
  providedIn: 'root',
})
export class CustomerTransactionService extends PagingService_v2<
  {
    code: string;
    createdTime: Date;
    createdBy: string;
    type: { id: number; name: string };
    fund: { id: number; name: string };
    status: string;
    amount: number;
    isPayment: boolean;
  },
  ParamKey
> {
  constructor() {
    super(`${environment.apiUrl}/api/Customer/GetTransactions`);
  }
}
