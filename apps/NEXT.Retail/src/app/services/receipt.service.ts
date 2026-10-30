import { inject, Injectable, LOCALE_ID } from '@angular/core';
import {
  Receipt,
  ReceiptStatusTrans,
  ReceiptType,
  ReceivedFromType,
} from '../models/transaction/receipt';
import { HttpContext } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { environment } from '../../environments/environment.development';
import {
  ENABLE_ERROR_ALERT,
  exportExcel,
  PageResult,
  PagingService_v2,
} from '@next.client/shared';
import { ParamKey } from '../models/shared/param-key';
import {
  convertToFormData,
} from '@next/d-mat-component';
import { DNotification, DNotificationType } from '@next.client/d-mat-kit';
import { timeRangeOptions } from '../utils/common-utils';
import { format } from 'date-fns';

type CreateRequestBody = {
  code?: string | null;
  note?: string | null;
  amount: number;
  typeId: number;
  toFundId: number;
  receivedFromId: number;
  receivedFromType: ReceivedFromType;
  files: File[] | FileList;
};

@Injectable({
  providedIn: 'root',
})
export class ReceiptService extends PagingService_v2<Receipt, ParamKey> {
  private readonly _notification = inject(DNotification);
  private _localeId = inject(LOCALE_ID);

  constructor() {
    super(`${environment.apiUrl}/api/Receipt/GetList`);
  }

  exportExcel(): void {
    const params = this.httpParams()
      .set(ParamKey.PageIndex, 0)
      .set(ParamKey.PageSize, 999999);

    this.http
      .get<PageResult<Receipt>>(this.fetchUrl, {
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
          const data = pageResult.data.map((receipt) => ({
            [$localize`:@@shared.label.voucherCode:Mã phiếu`]: {
              text: receipt.code,
              hyperlink: `${window.location.origin}${
                environment.production ? `/${this._localeId}` : ''
              }/transaction/finance/receipt/${receipt.code}`,
            },
            [$localize`:@@shared.label.createdTime:Thời gian tạo`]: new Date(
              receipt.createdTime
            ),
            [$localize`:@@shared.label.createdBy:Người tạo`]: receipt.createdBy,
            [$localize`:@@shared.label.updatedTime:Cập nhật lúc`]:
              receipt.updatedTime ? new Date(receipt.updatedTime) : '',
            [$localize`:@@shared.label.type:Phân loại`]: receipt.type.name,
            [$localize`:@@shared.label.status:Trạng thái`]:
              ReceiptStatusTrans[receipt.status],
            [$localize`:@@shared.label.amount:Giá trị`]: receipt.amount,
          }));

          const [fromDate, toDate] =
            this.getParamRef<[Date, Date]>(ParamKey.FromDate) ||
            timeRangeOptions()[3].value;

          //prettier-ignore
          const fileName = $localize`:@@shared.label.receipt:Phiếu thu` + `_${format(fromDate, 'dd-MM-yyyy')}_${format(toDate, 'dd-MM-yyyy')}`;

          exportExcel(data, fileName, {
            filterButtons: Array.from({ length: 7 }).map((_, index) =>
              [2, 4, 5].includes(index)
            ),
          });
        },
      });
  }

  fetchById(id: number, context?: HttpContext): Observable<Receipt> {
    return this.http.get<Receipt>(`${environment.apiUrl}/api/Receipt/Get`, {
      params: { id },
      context,
    });
  }

  fetchTotalValue(context?: HttpContext): Observable<{ amount: number }> {
    return this.http
      .get<number>(`${environment.apiUrl}/api/Receipt/GetTotal`, {
        context,
      })
      .pipe(map((response) => ({ amount: response })));
  }

  create(body: CreateRequestBody): Observable<Receipt> {
    return this.http.post<Receipt>(
      `${environment.apiUrl}/api/Receipt/Add`,
      convertToFormData(body)
    );
  }

  delete(id: number): Observable<unknown> {
    return this.http.delete<unknown>(
      `${environment.apiUrl}/api/Receipt/Delete`,
      { params: { id: id } }
    );
  }

  cancel(id: number, context?: HttpContext): Observable<unknown> {
    return this.http.put<unknown>(
      `${environment.apiUrl}/api/Receipt/Cancel`,
      null,
      { params: { id }, context }
    );
  }

  //#region Receipt Type
  fetchReceiptTypes(
    startWith: string | null,
    pageIndex: number,
    context?: HttpContext
  ): Observable<PageResult<ReceiptType>> {
    return this.http.get<PageResult<ReceiptType>>(
      `${environment.apiUrl}/api/Receipt/GetTypes`,
      {
        params: {
          search: startWith || '',
          index: pageIndex,
        },
        context,
      }
    );
  }

  createType(
    body: {
      name: string;
      isAccounted: boolean;
    },
    context?: HttpContext
  ): Observable<ReceiptType> {
    return this.http.post<ReceiptType>(
      `${environment.apiUrl}/api/Receipt/AddType`,
      body,
      { context }
    );
  }

  updateType(
    id: number,
    body: {
      name: string;
      isAccounted: boolean;
    },
    context?: HttpContext
  ): Observable<ReceiptType> {
    return this.http.put<ReceiptType>(
      `${environment.apiUrl}/api/Receipt/UpdateType`,
      body,
      { context }
    );
  }

  deleteType(id: number, context?: HttpContext): Observable<unknown> {
    return this.http.delete<unknown>(
      `${environment.apiUrl}/api/Receipt/DeleteType`,
      { params: { id }, context }
    );
  }
  //#endregion
}
