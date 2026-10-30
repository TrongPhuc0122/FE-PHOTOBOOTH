import { inject, Injectable, LOCALE_ID } from '@angular/core';
import {
  InvoiceDetail,
  Invoice,
  DeliveryStatusTrans,
  InvoiceStatusTrans,
} from '../models/transaction/invoice';
import { HttpContext } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ReturnInvoice } from '../models/transaction/return-invoice';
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
import { timeRangeOptions } from '../utils/common-utils';
import { AuthService } from './auth.service';

type ReturnInvoiceRequestBody = {
  invoiceId: number;
  products: {
    quantity: number;
    returnQuantity: number;
    productCode: string;
    productName: string;
  }[];
  note?: string | null;
};

@Injectable({
  providedIn: 'root',
})
export class InvoiceService extends PagingService_v2<Invoice, ParamKey> {
  private readonly _notification = inject(DNotification);
  private _localeId = inject(LOCALE_ID);
  private _userPermissions = inject(AuthService).permissions;

  constructor() {
    super(`${environment.apiUrl}/api/Invoice/GetOverviewList`);
  }

  exportExcel(): void {
    const params = this.httpParams()
      .set(ParamKey.PageIndex, 0)
      .set(ParamKey.PageSize, 999999);

    this.http
      .get<PageResult<Invoice>>(this.fetchUrl, {
        params,
        context: new HttpContext().set(ENABLE_ERROR_ALERT, false),
      })
      .subscribe({
        error: () =>
          this._notification.notify({
            type: DNotificationType.Error,
            message: $localize`:@@shared.message.exportExcel:Xuất dữ liệu ra file Excel thất bại. Vui lòng liên hệ quản trị viên để được hỗ trợ`,
          }),
        next: (pageResult) => {
          const data = pageResult.data.map((invoice) => ({
            [$localize`:@@invoice.label.code:Mã hóa đơn`]: {
              text: invoice.code,
              hyperlink: `${window.location.origin}${
                environment.production ? `/${this._localeId}` : ''
              }/transaction/invoice/${invoice.code}`,
            },
            [$localize`:@@shared.label.branch:Chi nhánh`]: invoice.branch.name,
            [$localize`:@@shared.label.createdTime:Thời gian tạo`]: new Date(
              invoice.createdTime
            ),
            [$localize`:@@shared.label.deliveryStatus:Trạng thái giao hàng`]:
              DeliveryStatusTrans[invoice.deliveryStatus],
            [$localize`:@@shared.label.customer:Khách hàng`]:
              invoice.customerName || '',
            [$localize`:@@shared.label.status:Trạng thái`]:
              InvoiceStatusTrans[invoice.status],
            [$localize`:@@invoice.label.totalProductValue:Tổng tiền hàng`]:
              invoice.amount,
            [$localize`:@@shared.label.discount:Giảm giá`]: invoice.discount,
            [$localize`:@@shared.label.total:Tổng cộng`]:
              invoice.amount +
              (invoice?.shippingFeeDiff || 0) -
              invoice.discount,
            [$localize`:@@shared.label.serviceFee:Chi phí dịch vụ`]:
              invoice.serviceFee || 0,
            ...(this._userPermissions().includes('GetCost')
              ? {
                  [$localize`:@@product.label.cost:Giá vốn`]: invoice.cost,
                }
              : {}),
          }));

          const [fromDate, toDate] =
            this.getParamRef<[Date, Date]>(ParamKey.FromDate) ||
            timeRangeOptions()[3].value;

          // prettier-ignore
          const fileName = $localize`:@@shared.label.invoice:Hóa đơn` + `_${format(fromDate, 'dd-MM-yyyy')}_${format(toDate, 'dd-MM-yyyy')}`;

          exportExcel(data, fileName, {
            filterButtons: Array.from({ length: 11 }).map((_, index) =>
              [1, 3, 4, 5, 6].includes(index)
            ),
          });
        },
      });
  }

  fetchById(id: number, context?: HttpContext): Observable<InvoiceDetail> {
    return this.http.get<InvoiceDetail>(
      `${environment.apiUrl}/api/Invoice/Get`,
      { params: { id }, context }
    );
  }

  fetchReturnInvoiceById(
    id: number,
    context?: HttpContext
  ): Observable<ReturnInvoice> {
    return this.http.get<ReturnInvoice>(
      `${environment.apiUrl}/api/InvoiceReturn/Get`,
      { params: { invoiceId: id }, context }
    );
  }

  fetchTotalValue(context?: HttpContext): Observable<{
    amount: number;
    discount: number;
    amountPaid: number;
    shippingFeeDiff: number;
    serviceFee: number;
    cost: number;
  }> {
    return this.http.get<{
      amount: number;
      discount: number;
      amountPaid: number;
      shippingFeeDiff: number;
      serviceFee: number;
      cost: number;
    }>(`${environment.apiUrl}/api/Invoice/GetTotal`, {
      params: this.httpParams(),
      context,
    });
  }

  create(
    body: Partial<InvoiceDetail>,
    context?: HttpContext
  ): Observable<InvoiceDetail> {
    return this.http.post<InvoiceDetail>(
      `${environment.apiUrl}/api/Invoice/Add`,
      body,
      { context }
    );
  }

  delete(id: number): Observable<unknown> {
    return this.http.delete<unknown>(
      `${environment.apiUrl}/api/Invoice/Delete`,
      { params: { id } }
    );
  }

  update(
    id: number,
    body: Partial<InvoiceDetail>,
    context?: HttpContext
  ): Observable<InvoiceDetail> {
    return this.http.put<InvoiceDetail>(
      `${environment.apiUrl}/api/Invoice/Update`,
      { ...body, id },
      { context }
    );
  }

  cancel(id: number, context?: HttpContext): Observable<unknown> {
    return this.http.put<unknown>(
      `${environment.apiUrl}/api/Invoice/Cancel`,
      null,
      { params: { id }, context }
    );
  }

  returnProducts(
    body: ReturnInvoiceRequestBody,
    context?: HttpContext
  ): Observable<ReturnInvoice> {
    return this.http.post<ReturnInvoice>(
      `${environment.apiUrl}/api/InvoiceReturn/Add`,
      body,
      { context }
    );
  }

  updateReturnProducts(
    id: number,
    body: ReturnInvoiceRequestBody,
    context?: HttpContext
  ): Observable<ReturnInvoice> {
    return this.http.put<ReturnInvoice>(
      `${environment.apiUrl}/api/InvoiceReturn/Update`,
      { id, ...body },
      { context }
    );
  }

  cancelReturnProducts(id: number, context?: HttpContext): Observable<unknown> {
    return this.http.put<unknown>(
      `${environment.apiUrl}/api/InvoiceReturn/Cancel`,
      null,
      { params: { id }, context }
    );
  }
}
