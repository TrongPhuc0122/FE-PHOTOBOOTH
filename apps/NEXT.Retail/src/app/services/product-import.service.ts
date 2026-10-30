import { inject, Injectable, LOCALE_ID } from '@angular/core';
import {
  ImportStatusTrans,
  ProductImport,
} from '../models/transaction/product-import';
import { HttpContext } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ReturnImport } from '../models/transaction/return-import';
import { environment } from '../../environments/environment.development';
import {
  ENABLE_ERROR_ALERT,
  exportExcel,
  PageResult,
  PagingService_v2,
} from '@next.client/shared';
import { ParamKey } from '../models/shared/param-key';
import { DNotification, DNotificationType } from '@next.client/d-mat-kit';
import { timeRangeOptions } from '../utils/common-utils';
import { format } from 'date-fns';

type ReturnProductRequestBody = {
  importId: number;
  discount: number;
  products: {
    quantity: number;
    returnQuantity: number;
    returnPrice: number;
    batchCode: string;
    productCode: string;
    productName: string;
  }[];
  note?: string | null;
};

@Injectable({
  providedIn: 'root',
})
export class ProductImportService extends PagingService_v2<
  ProductImport,
  ParamKey
> {
  private readonly _notification = inject(DNotification);
  private _localeId = inject(LOCALE_ID);

  constructor() {
    super(`${environment.apiUrl}/api/Import/GetList`);
  }

  exportExcel(): void {
    const params = this.httpParams()
      .set(ParamKey.PageIndex, 0)
      .set(ParamKey.PageSize, 999999);

    this.http
      .get<PageResult<ProductImport>>(this.fetchUrl, {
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
          const data = pageResult.data.map((productImport) => ({
            'Mã phiếu nhập': {
              text: productImport.code,
              hyperlink: `${window.location.origin}${
                environment.production ? `/${this._localeId}` : ''
              }/transaction/product-import/${productImport.code}`,
            },
            [$localize`:@@shared.label.createdTime:Thời gian tạo`]: new Date(
              productImport.createdTime
            ),
            [$localize`:@@shared.label.createdBy:Người tạo`]:
              productImport.createdBy,
            [$localize`:@@shared.label.supplier:Nhà cung cấp`]:
              productImport.supplier.name,
            [$localize`:@@shared.label.status:Trạng thái`]:
              ImportStatusTrans[productImport.status],
            [$localize`:@@productImport.label.payable:Tổng tiền hàng`]:
              productImport.amount,
            [$localize`:@@shared.label.discount:Giảm giá`]:
              productImport.discount,
            [$localize`:@@productImport.label.amountPaidToSupplier:Đã trả nhà cung cấp`]:
              productImport.amountPaid,
          }));

          const [fromDate, toDate] =
            this.getParamRef<[Date, Date]>(ParamKey.FromDate) ||
            timeRangeOptions()[3].value;

          // prettier-ignore
          const fileName = $localize`:@@shared.label.productImport:Phiếu nhập hàng` + `_${format(fromDate, 'dd-MM-yyyy')}_${format(toDate, 'dd-MM-yyyy')}`;

          exportExcel(data, fileName, {
            filterButtons: Array.from({ length: 8 }).map((_, index) =>
              [2, 3, 4].includes(index)
            ),
          });
        },
      });
  }

  fetchById(id: number, context?: HttpContext): Observable<ProductImport> {
    return this.http.get<ProductImport>(
      `${environment.apiUrl}/api/Import/Get`,
      { params: { id }, context }
    );
  }

  fetchReturnImportById(
    id: number,
    context?: HttpContext
  ): Observable<ReturnImport> {
    return this.http.get<ReturnImport>(
      `${environment.apiUrl}/api/ImportReturn/Get`,
      { params: { importId: id }, context }
    );
  }

  fetchTotalValue(context?: HttpContext): Observable<{
    amount: number;
    discount: number;
    amountPaid: number;
  }> {
    return this.http.get<{
      amount: number;
      discount: number;
      amountPaid: number;
    }>(`${environment.apiUrl}/api/Import/GetTotal`, {
      params: this.httpParams(),
      context,
    });
  }

  create(
    body: Partial<ProductImport>,
    context?: HttpContext
  ): Observable<ProductImport> {
    return this.http.post<ProductImport>(
      `${environment.apiUrl}/api/Import/Add`,
      body,
      { context }
    );
  }

  cancel(id: number, context?: HttpContext): Observable<unknown> {
    return this.http.put<unknown>(
      `${environment.apiUrl}/api/Import/Cancel`,
      null,
      { params: { id }, context }
    );
  }

  delete(id: number, context?: HttpContext): Observable<unknown> {
    return this.http.delete<unknown>(
      `${environment.apiUrl}/api/Import/Delete`,
      { params: { id }, context }
    );
  }

  update(
    id: number,
    body: Partial<ProductImport>,
    context?: HttpContext
  ): Observable<ProductImport> {
    return this.http.put<ProductImport>(
      `${environment.apiUrl}/api/Import/Update`,
      { id, ...body },
      { context }
    );
  }

  returnProducts(
    body: ReturnProductRequestBody,
    context?: HttpContext
  ): Observable<ReturnImport> {
    return this.http.post<ReturnImport>(
      `${environment.apiUrl}/api/ImportReturn/Add`,
      body,
      { context }
    );
  }

  updateReturnProducts(
    id: number,
    body: ReturnProductRequestBody,
    context?: HttpContext
  ): Observable<ReturnImport> {
    return this.http.put<ReturnImport>(
      `${environment.apiUrl}/api/ImportReturn/Update`,
      { id, ...body },
      { context }
    );
  }

  cancelReturnProducts(id: number, context?: HttpContext): Observable<unknown> {
    return this.http.put<unknown>(
      `${environment.apiUrl}/api/ImportReturn/Cancel`,
      null,
      { params: { id }, context }
    );
  }
}
