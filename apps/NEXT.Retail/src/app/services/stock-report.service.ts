import { inject, Injectable, LOCALE_ID } from '@angular/core';
import { ProductStock } from '../models/product/product-stock';
import { HttpContext } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment.development';
import {
  ENABLE_ERROR_ALERT,
  exportExcel,
  PageResult,
  PagingService_v2,
} from '@next.client/shared';
import { ParamKey } from '../models/shared/param-key';
import { DNotification, DNotificationType } from '@next.client/d-mat-kit';
import { format, startOfMonth } from 'date-fns';

@Injectable({
  providedIn: 'root',
})
export class StockReportService extends PagingService_v2<
  ProductStock,
  ParamKey
> {
  private readonly _notification = inject(DNotification);
  private _localeId = inject(LOCALE_ID);

  constructor() {
    super(`${environment.apiUrl}/api/ProductReport/GetStockReport`);
  }

  exportExcel(): void {
    const params = this.httpParams()
      .set(ParamKey.PageIndex, 0)
      .set(ParamKey.PageSize, 999999);

    this.http
      .get<PageResult<ProductStock>>(this.fetchUrl, {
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
          const data = pageResult.data.map((product) => ({
            [$localize`:@@product.label.code:Mã hàng`]: {
              text: product.code,
              hyperlink: `${window.location.origin}${
                environment.production ? `/${this._localeId}` : ''
              }/product/list/${product.code}`,
            },
            [$localize`:@@product.label.name:Tên hàng`]: product.name,
            [$localize`:@@inventory.label.initialQuantity:Tồn đầu kỳ`]:
              product.initialInventory,
            [$localize`:@@inventory.label.importQuantity:Số lượng nhập đầu kỳ`]:
              product.importQuantity,
            [$localize`:@@inventory.label.importAmount:Giá trị nhập`]:
              product.importAmount,
            [$localize`:@@inventory.label.exportQuantity:Số lượng xuất`]:
              product.exportQuantity,
            [$localize`:@@inventory.label.exportAmount:Giá trị xuất`]:
              product.exportAmount,
            [$localize`:@@inventory.label.stockQuantity:Tồn cuối kì`]:
              product.stockQuantity,
            [$localize`:@@product.label.cost:Giá vốn`]: product.cost,
            [$localize`:@@inventory.label.stockAmount:Giá trị cuối kỳ`]:
              product.stockAmount,
          }));

          const fromDate =
            this.getParamRef<Date>(ParamKey.FromDate) ||
            startOfMonth(new Date());

          const fileName =
            $localize`:@@inventory.file.name:Báo cáo xuất nhập tồn` +
            `_${format(fromDate, 'dd-MM-yyyy')}`;

          exportExcel(data, fileName);
        },
      });
  }

  fetchTotalValue(context?: HttpContext): Observable<{
    total: number;
    initialInventory: number;
    importQuantity: number;
    importAmount: number;
    exportQuantity: number;
    exportAmount: number;
    stockQuantity: number;
    stockAmount: number;
  }> {
    return this.http.get<{
      total: number;
      initialInventory: number;
      importQuantity: number;
      importAmount: number;
      exportQuantity: number;
      exportAmount: number;
      stockQuantity: number;
      stockAmount: number;
    }>(`${environment.apiUrl}/api/ProductReport/GetTotalStockReport`, {
      params: this.params(),
      context,
    });
  }
}
