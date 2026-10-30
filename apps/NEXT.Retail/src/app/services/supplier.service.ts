import { inject, Injectable, LOCALE_ID } from '@angular/core';
import {
  Supplier,
  SupplierStatus,
  SupplierStatusTrans,
} from '../models/partner/supplier';
import { HttpContext } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { ProductImport } from '../models/transaction/product-import';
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
  status: SupplierStatus;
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
export class SupplierService extends PagingService_v2<Supplier, ParamKey> {
  private readonly _notification = inject(DNotification);
  private _localeId = inject(LOCALE_ID);

  constructor() {
    super(`${environment.apiUrl}/api/Supplier/GetList`);
  }

  exportExcel(): void {
    const params = this.httpParams()
      .set(ParamKey.PageIndex, 0)
      .set(ParamKey.PageSize, 999999);

    this.http
      .get<PageResult<Supplier>>(this.fetchUrl, {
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
          const data = pageResult.data.map((supplier) => ({
            [$localize`:@@supplier.label.code:Mã nhà cung cấp`]: {
              text: supplier.code,
              hyperlink: `${window.location.origin}${
                environment.production ? `/${this._localeId}` : ''
              }/partner/supplier/${supplier.code}`,
            },
            [$localize`:@@supplier.label.name:Tên nhà cung cấp`]: supplier.name,
            [$localize`:@@shared.label.phoneNumber:Điện thoại`]:
              supplier.phoneNumber || '',
            [$localize`:@@shared.label.address:Địa chỉ`]: supplier.address,
            [$localize`:@@shared.label.createdTime:Thời gian tạo`]: new Date(
              supplier.createdTime
            ),
            [$localize`:@@shared.label.debt:Nợ`]: supplier.debt || 0,
            [$localize`:@@supplier.label.purchase:Tổng mua`]:
              supplier.purchase || 0,
            [$localize`:@@shared.label.status:Trạng thái`]:
              SupplierStatusTrans[supplier.status],
          }));

          const fileName =
            $localize`:@@shared.label.supplier:Nhà cung cấp` +
            `_${format(new Date(), 'dd-MM-yyyy_HHmmss')}`;

          exportExcel(data, fileName, {
            filterButtons: Array.from({ length: 8 }).map(
              (_, index) => index === 7
            ),
          });
        },
      });
  }

  fetchTotalValue(context?: HttpContext): Observable<{
    debt: number;
    purchase: number;
  }> {
    return this.http
      .get<{
        totalDebt: number;
        totalPurchase: number;
      }>(`${environment.apiUrl}/api/Supplier/GetTotal`, {
        context,
        params: this.httpParams(),
      })
      .pipe(
        map(({ totalDebt, totalPurchase }) => ({
          debt: totalDebt,
          purchase: totalPurchase,
        }))
      );
  }

  create(body: CreateRequestBody, context?: HttpContext): Observable<Supplier> {
    return this.http.post<Supplier>(
      `${environment.apiUrl}/api/Supplier/Add`,
      body,
      { context }
    );
  }

  delete(id: number, context?: HttpContext): Observable<unknown> {
    return this.http.delete<unknown>(
      `${environment.apiUrl}/api/Supplier/Delete`,
      { params: { id }, context }
    );
  }

  update(
    id: number,
    body: UpdateRequestBody,
    context?: HttpContext
  ): Observable<Supplier> {
    return this.http.put<Supplier>(
      `${environment.apiUrl}/api/Supplier/Update`,
      { id, ...body },
      { context }
    );
  }

  deactivate(id: number, context?: HttpContext): Observable<unknown> {
    return this.http.put<unknown>(
      `${environment.apiUrl}/api/Supplier/Deactivate`,
      {},
      { params: { id }, context }
    );
  }
}

@Injectable({
  providedIn: 'root',
})
export class SupplierImportService extends PagingService_v2<
  ProductImport,
  ParamKey
> {
  constructor() {
    super(`${environment.apiUrl}/api/Supplier/GetImports`);
  }
}

@Injectable({
  providedIn: 'root',
})
export class SupplierTransactionService extends PagingService_v2<
  {
    code: string;
    createdTime: Date;
    type: { id: number; name: string };
    fund: { id: number; name: string };
    status: string;
    amount: number;
    isPayment: boolean;
  },
  ParamKey
> {
  constructor() {
    super(`${environment.apiUrl}/api/Supplier/GetTransactions`);
  }
}
