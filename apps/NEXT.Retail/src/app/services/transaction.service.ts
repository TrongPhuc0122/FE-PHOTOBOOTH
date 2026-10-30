import { inject, Injectable, LOCALE_ID } from '@angular/core';
import { Transaction } from '../models/transaction/transaction';
import { environment } from '../../environments/environment.development';
import {
  ENABLE_ERROR_ALERT,
  exportExcel,
  PageResult,
  PagingService_v2,
} from '@next.client/shared';
import { ExcelExportService, IExcelColumn } from '@next/d-mat-component';
import { ParamKey } from '../models/shared/param-key';
import { DNotification, DNotificationType } from '@next.client/d-mat-kit';
import { HttpContext } from '@angular/common/http';
import { timeRangeOptions } from '../utils/common-utils';
import { FinanceFund } from '../models/transaction/finance-fund';
import { format } from 'date-fns';

@Injectable({
  providedIn: 'root',
})
export class TransactionService extends PagingService_v2<
  Transaction,
  ParamKey
> {
  private readonly _notification = inject(DNotification);
  private _localeId = inject(LOCALE_ID);

  constructor() {
    super(`${environment.apiUrl}/api/FinanceFund/GetTransactions`);
  }

  exportExcel(financeFund: FinanceFund): void {
    const params = this.httpParams()
      .set(ParamKey.PageIndex, 0)
      .set(ParamKey.PageSize, 999999);

    this.http
      .get<PageResult<Transaction>>(this.fetchUrl, {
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
          const data = pageResult.data.map((transaction) => ({
            [$localize`:@@shared.label.voucherCode:Mã phiếu`]: {
              text: transaction.voucherCode,
              hyperlink: `${window.location.origin}${
                environment.production ? `/${this._localeId}` : ''
              }/transaction/finance/${
                transaction.status ? 'receipt' : 'payment'
              }/${transaction.voucherCode}`,
            },
            [$localize`:@@shared.label.createdTime:Thời gian tạo`]: new Date(
              transaction.createdTime
            ),
            [$localize`:@@shared.label.createdBy:Người tạo`]:
              transaction.createdBy,
            [$localize`:@@shared.label.voucherType:Loại phiếu`]:
              transaction.status
                ? $localize`:@@shared.label.receipt:Phiếu thu`
                : $localize`:@@shared.label.payment:Phiếu chi`,
            [$localize`:@@shared.label.transactionPerson:Đối tượng nộp/nhận`]:
              transaction.transactionPerson,
            [$localize`:@@shared.label.amount:Giá trị`]: transaction.status
              ? +transaction.amount
              : -transaction.amount,
          }));

          const [fromDate, toDate] =
            this.getParamRef<[Date, Date]>(ParamKey.FromDate) ||
            timeRangeOptions()[3].value;

          //prettier-ignore
          const fileName = $localize`:@@transaction.file.name:Giao dịch sổ quỹ` + `_${
            financeFund.name
          }_${format(fromDate, 'dd-MM-yyyy')}_${format(toDate, 'dd-MM-yyyy')}`;

          exportExcel(data, fileName, {
            filterButtons: Array.from({ length: 7 }).map((_, index) =>
              [2, 4, 5].includes(index)
            ),
          });
        },
      });
  }
}
