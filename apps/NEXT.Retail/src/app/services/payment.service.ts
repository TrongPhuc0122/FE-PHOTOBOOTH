import { inject, Injectable, LOCALE_ID } from '@angular/core';
import {
  Payment,
  PaymentStatusTrans,
  PaymentType,
} from '../models/transaction/payment';
import { HttpContext } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { environment } from '../../environments/environment.development';
import {
  ENABLE_ERROR_ALERT,
  exportExcel,
  PageResult,
  PagingService_v2,
} from '@next.client/shared';
import {
  convertToFormData,
  ExcelExportService,
  IExcelColumn,
} from '@next/d-mat-component';
import { ParamKey } from '../models/shared/param-key';
import { DNotification, DNotificationType } from '@next.client/d-mat-kit';
import { timeRangeOptions } from '../utils/common-utils';
import { format } from 'date-fns';

type CreateRequestBody = {
  code?: string | null;
  note?: string | null;
  amount: number;
  typeId: number;
  fromFundId: number;
  paidForId: number;
  files: FileList | File[];
};

@Injectable({
  providedIn: 'root',
})
export class PaymentService extends PagingService_v2<Payment, ParamKey> {
  private readonly _notification = inject(DNotification);
  private _localeId = inject(LOCALE_ID);

  constructor() {
    super(`${environment.apiUrl}/api/Payment/GetList`);
  }

  exportExcel(): void {
    const params = this.httpParams()
      .set(ParamKey.PageIndex, 0)
      .set(ParamKey.PageSize, 999999);

    this.http
      .get<PageResult<Payment>>(this.fetchUrl, {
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
          const data = pageResult.data.map((payment) => ({
            [$localize`:@@shared.label.voucherCode:Mã phiếu`]: {
              text: payment.code,
              hyperlink: `${window.location.origin}${
                environment.production ? `/${this._localeId}` : ''
              }/transaction/finance/payment/${payment.code}`,
            },
            [$localize`:@@shared.label.createdTime:Thời gian tạo`]: new Date(
              payment.createdTime
            ),
            [$localize`:@@shared.label.updatedTime:Cập nhật lúc`]:
              payment.updatedTime ? new Date(payment.updatedTime) : '',
            [$localize`:@@shared.label.createdBy:Người tạo`]: payment.createdBy,
            [$localize`:@@shared.label.type:Phân loại`]: payment.type.name,
            [$localize`:@@shared.label.status:Trạng thái`]:
              PaymentStatusTrans[payment.status],
            [$localize`:@@shared.label.amount:Giá trị`]: payment.amount,
          }));

          const [fromDate, toDate] =
            this.getParamRef<[Date, Date]>(ParamKey.FromDate) ||
            timeRangeOptions()[3].value;

          // prettier-ignore
          const fileName = $localize`:@@shared.label.payment:Phiếu chi` + `_${format(fromDate, 'dd-MM-yyyy')}_${format(toDate, 'dd-MM-yyyy')}`;

          exportExcel(data, fileName, {
            filterButtons: Array.from({ length: 7 }).map((_, index) =>
              [3, 4, 5].includes(index)
            ),
          });
        },
      });
  }

  fetchById(id: number, context?: HttpContext): Observable<Payment> {
    return this.http.get<Payment>(`${environment.apiUrl}/api/Payment/Get`, {
      params: { id },
      context: context,
    });
  }

  fetchTotalValue(context?: HttpContext): Observable<{ amount: number }> {
    return this.http
      .get<number>(`${environment.apiUrl}/api/Payment/GetTotal`, {
        context,
      })
      .pipe(map((response) => ({ amount: response })));
  }

  create(body: CreateRequestBody, context?: HttpContext): Observable<Payment> {
    return this.http.post<Payment>(
      `${environment.apiUrl}/api/Payment/Add`,
      convertToFormData(body),
      { context }
    );
  }

  delete(id: number, context?: HttpContext): Observable<unknown> {
    return this.http.delete<unknown>(
      `${environment.apiUrl}/api/Payment/Delete`,
      { params: { id }, context }
    );
  }

  cancel(id: number, context?: HttpContext): Observable<unknown> {
    return this.http.put<unknown>(
      `${environment.apiUrl}/api/Payment/Cancel`,
      null,
      { params: { id }, context }
    );
  }

  //#region Payment Type
  fetchPaymentTypes(
    startWith: string | null,
    pageIndex: number,
    context?: HttpContext
  ): Observable<PageResult<PaymentType>> {
    return this.http.get<PageResult<PaymentType>>(
      `${environment.apiUrl}/api/Payment/GetTypes`,
      {
        params: {
          [ParamKey.Search]: startWith || '',
          [ParamKey.PageIndex]: pageIndex,
        },
        context,
      }
    );
  }

  createType(
    body: { name: string; isAccounted: boolean },
    context?: HttpContext
  ): Observable<PaymentType> {
    return this.http.post<PaymentType>(
      `${environment.apiUrl}/api/Payment/AddType`,
      body,
      { context }
    );
  }

  updateType(
    id: number,
    body: { name: string; isAccounted: boolean },
    context?: HttpContext
  ): Observable<PaymentType> {
    return this.http.put<PaymentType>(
      `${environment.apiUrl}/api/Payment/UpdateType`,
      { id, ...body },
      { context }
    );
  }

  deleteType(id: number, context?: HttpContext): Observable<unknown> {
    return this.http.delete<unknown>(
      `${environment.apiUrl}/api/Payment/DeleteType`,
      { params: { id }, context }
    );
  }
  //#endregion
}
