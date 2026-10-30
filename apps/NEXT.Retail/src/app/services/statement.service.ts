import { inject, Injectable, LOCALE_ID } from '@angular/core';
import { Statement, StatementType } from '../models/transaction/statement';
import { environment } from '../../environments/environment.development';
import {
  ENABLE_ERROR_ALERT,
  exportExcel,
  PageResult,
  PagingService_v2,
} from '@next.client/shared';
import { ParamKey } from '../models/shared/param-key';
import { DNotification, DNotificationType } from '@next.client/d-mat-kit';
import { HttpContext } from '@angular/common/http';
import { format } from 'date-fns';
import { timeRangeOptions } from '../utils/common-utils';

@Injectable({
  providedIn: 'root',
})
export class StatementService extends PagingService_v2<Statement, ParamKey> {
  private readonly _notification = inject(DNotification);
  private _localeId = inject(LOCALE_ID);

  constructor() {
    super(`${environment.apiUrl}/api/Statement/GetList`);
  }

  exportExcel(): void {
    const params = this.httpParams()
      .set(ParamKey.PageIndex, 0)
      .set(ParamKey.PageSize, 999999);

    this.http
      .get<PageResult<Statement>>(this.fetchUrl, {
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
          const data = pageResult.data.map((statement) => ({
            [$localize`:@@shared.label.createdTime:Thời gian tạo`]: new Date(
              statement.createdTime
            ),
            [$localize`:@@statement.label.type:Loại quyết toán`]:
              statement.type === StatementType.Withdrawal
                ? $localize`:@@statement.label.type.withdrawal:Rút tiền`
                : $localize`:@@statement.label.type.invoice:Quyết toán đơn hàng`,
            [$localize`:@@shared.label.amount:Giá trị`]: statement.amount,
            [$localize`:@@shared.label.transactionId:Mã giao dịch`]:
              statement.statementId || '',
            [$localize`:@@statement.label.invoiceCode:Mã đơn hàng`]:
              statement.invoiceCode
                ? {
                    text: statement.invoiceCode,
                    hyperlink: `${window.location.origin}${
                      environment.production ? `/${this._localeId}` : ''
                    }/transaction/invoice/${statement.invoiceCode}`,
                  }
                : '',
          }));

          const [fromDate, toDate] =
            this.getParamRef<[Date, Date]>(ParamKey.FromDate) ||
            timeRangeOptions()[3].value;

          //prettier-ignore
          const fileName = $localize`:@@statement.file.name:Giao dịch quyết toán` + `_${format(fromDate, 'dd-MM-yyyy')}_${format(toDate, 'dd-MM-yyyy')}`;

          exportExcel(data, fileName, {
            filterButtons: Array.from({ length: 5 }).map(
              (_, index) => index === 1
            ),
          });
        },
      });
  }
}
