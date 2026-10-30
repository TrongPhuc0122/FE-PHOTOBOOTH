import { inject, Injectable, LOCALE_ID } from '@angular/core';
import {
  Product,
  ProductStatus,
  ProductStatusTrans,
} from '../models/product/product-detail';
import { HttpContext } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ProductBranchStock } from '../models/product/product-branch-stock';
import { Invoice, InvoiceStatusTrans } from '../models/transaction/invoice';
import { Batch } from '../models/transaction/product-import';
import { environment } from '../../environments/environment.development';
import { StockAudit } from '../models/product/stock-audit';
import {
  ENABLE_ERROR_ALERT,
  exportExcel,
  PageResult,
  PagingService_v2,
} from '@next.client/shared';
import { ParamKey } from '../models/shared/param-key';
import { DNotification, DNotificationType } from '@next.client/d-mat-kit';
import { AuthService } from './auth.service';
import { format } from 'date-fns';
import { timeRangeOptions } from '../utils/common-utils';

type BaseRequestBody = {
  code: string | null;
  barCode: string | null;
  name: string | null;
  description: string | null;
  unitPrice: number;
  basicUnit: string;
  units: string;
  weight: number;
  weightUnit: string;
  note: string | null;
  categoryId: number;
  brandId: number;
  positionId: number;
  images: { id: number; url: string; image: string; pin: boolean }[];
};

type CreateComboRequestBody = BaseRequestBody & {
  isGlobal: boolean;
  branchIds?: number[];
  components: { id: number; code: string; name: string; quantity: number }[];
};

type UpdateComboRequestBody = BaseRequestBody & {
  components: { id: number; code: string; name: string; quantity: number }[];
  status: ProductStatus;
};

type UpdateRequestBody = BaseRequestBody & {
  cost: number;
  quantityBefore: number;
  quantityAfter: number;
  status: ProductStatus;
};

type CreateRequestBody = BaseRequestBody & {
  cost: number;
  isGlobal: boolean;
  branchIds?: number[];
  quantityAfter: number;
};

@Injectable({
  providedIn: 'root',
})
export class ProductService extends PagingService_v2<Product, ParamKey> {
  private _notification = inject(DNotification);
  private _userPermissions = inject(AuthService).permissions;
  private _localeId = inject(LOCALE_ID);

  constructor() {
    super(`${environment.apiUrl}/api/Product/GetList`);
  }

  exportExcel(): void {
    const params = this.httpParams()
      .set(ParamKey.PageIndex, 0)
      .set(ParamKey.PageSize, 999999);

    this.http
      .get<PageResult<Product>>(this.fetchUrl, {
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
            [$localize`:@@product.label.code:Mã hàng`]: product.code
              ? {
                  text: product.code,
                  hyperlink: `${window.location.origin}${
                    environment.production ? `/${this._localeId}` : ''
                  }/product/list/${product.code}`,
                }
              : '',
            [$localize`:@@shared.label.barcode:Mã vạch`]: product.barCode || '',
            [$localize`:@@product.label.name:Tên hàng`]: product.name,
            [$localize`:@@shared.label.category:Nhóm hàng`]:
              product.category?.name || '',
            [$localize`:@@product.label.isCombo:Loại hàng`]: product.isCombo
              ? 'Combo'
              : $localize`:@@product.isCombo.false:Hàng hóa`,
            [$localize`:@@shared.label.brand:Thương hiệu`]:
              product.brand?.name || '',
            [$localize`:@@shared.label.supplier:Nhà cung cấp`]:
              product.suppliers || '',
            [$localize`:@@shared.label.sellPrice:Giá bán`]: product.unitPrice,
            ...(this._userPermissions().includes('GetCost')
              ? { [$localize`:@@product.label.cost:Giá vốn`]: product.cost }
              : {}),
            [$localize`:@@shared.label.stock:Tồn kho`]: product.quantity,
            [$localize`:@@product.label.reservedQuantity:Khách đặt`]:
              product.reservedQuantity || 0,
            [$localize`:@@shared.label.position:Vị trí`]:
              product.position?.name || '',
            [$localize`:@@shared.label.createdTime:Thời gian tạo`]:
              product.createdTime ? new Date(product.createdTime) : '',
            [$localize`:@@product.label.isSynced:Liên kết kênh bán`]:
              product.isSynced
                ? $localize`:@@product.isSynced.true:Đã liên kết`
                : $localize`:@@product.isSynced.false:Chưa liên kết`,
            [$localize`:@@shared.label.status:Trạng thái`]:
              ProductStatusTrans[product.status],
          }));

          const fileName =
            $localize`:@@shared.label.product:Hàng hóa` +
            `_${format(new Date(), 'dd-MM-yyyy_HHmmss')}`;

          exportExcel(data, fileName, {
            filterButtons: Array.from({ length: 15 }).map((_, index) =>
              [3, 4, 5, , 11, 13, 14].includes(index)
            ),
          });
        },
      });
  }

  fetchBycode(code: string, context?: HttpContext): Observable<Product> {
    return this.http.get<Product>(`${environment.apiUrl}/api/Product/Get`, {
      params: { code },
      context,
    });
  }

  fetchTotalValue(context?: HttpContext): Observable<{
    cost: number;
    quantity: number;
  }> {
    return this.http.get<{
      cost: number;
      quantity: number;
    }>(`${environment.apiUrl}/api/Product/GetTotalInventory`, {
      context,
      params: this.httpParams(),
    });
  }

  fetchBranchStockById(
    id: number,
    context?: HttpContext
  ): Observable<ProductBranchStock[]> {
    return this.http.get<ProductBranchStock[]>(
      `${environment.apiUrl}/api/Product/GetBranch`,
      { params: { id }, context }
    );
  }

  create(
    body: CreateComboRequestBody,
    context?: HttpContext
  ): Observable<Product>;
  create(body: CreateRequestBody, context?: HttpContext): Observable<Product>;
  create(
    body: CreateRequestBody | CreateComboRequestBody,
    context?: HttpContext
  ): Observable<Product> {
    const isAuthorizedToUpdateCost =
      this._userPermissions().includes('GetCost');

    if (!isAuthorizedToUpdateCost) delete (body as any).cost;

    return this.http.post<Product>(
      `${environment.apiUrl}/api/Product/Add`,
      { ...body, status: ProductStatus.Active },
      { context }
    );
  }

  createList(
    products: {
      name: string;
      code?: string;
      barCode?: string;
      description?: string;
      quantity?: number;
      unitPrice?: number;
      cost?: number;
      brand?: string;
      category?: string;
      note?: string;
      basicUnit?: string;
      position?: string;
      isGlobal: boolean;
      weight?: number;
      weightUnit?: string;
    }[],
    context?: HttpContext
  ): Observable<unknown> {
    return this.http.post<unknown>(
      `${environment.apiUrl}/api/Product/Import`,
      products,
      { context }
    );
  }

  update(
    id: number,
    body: UpdateComboRequestBody,
    context?: HttpContext
  ): Observable<unknown>;
  update(
    id: number,
    body: UpdateRequestBody,
    context?: HttpContext
  ): Observable<unknown>;
  update(
    id: number,
    body: UpdateComboRequestBody | UpdateRequestBody,
    context?: HttpContext
  ): Observable<unknown> {
    const isAuthorizedToUpdateCost =
      this._userPermissions().includes('GetCost');

    if (!isAuthorizedToUpdateCost) delete (body as any).cost;

    return this.http.put<unknown>(
      `${environment.apiUrl}/api/Product/Update`,
      { id, ...body },
      { context }
    );
  }

  delete(id: number, context?: HttpContext): Observable<unknown> {
    return this.http.delete<unknown>(
      `${environment.apiUrl}/api/Product/Delete`,
      { params: { id }, context }
    );
  }
}

@Injectable({
  providedIn: 'root',
})
export class ProductInvoiceService extends PagingService_v2<Invoice, ParamKey> {
  private readonly _notification = inject(DNotification);
  private _localeId = inject(LOCALE_ID);

  constructor() {
    super(`${environment.apiUrl}/api/Product/GetInvoices`);
  }

  exportExcel(): void {
    const params = this.httpParams()
      .set(ParamKey.PageIndex, 0)
      .set(ParamKey.PageSize, 999999);

    this.http
      .get<PageResult<Invoice>>(this.fetchUrl, {
        params: params,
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
            [$localize`:@@shared.label.customer:Khách hàng`]:
              invoice.customerName,
            [$localize`:@@shared.label.quantity:Số lượng`]: (invoice as any)
              .quantity,
            [$localize`:@@shared.label.status:Trạng thái`]:
              InvoiceStatusTrans[invoice.status],
          }));

          const [fromDate, toDate] =
            this.getParamRef<[Date, Date]>(ParamKey.FromDate) ||
            timeRangeOptions()[3].value;

          // prettier-ignore
          const fileName = $localize`:@@shared.label.invoice:Hóa đơn` + `_${format(fromDate, 'dd-MM-yyyy')}_${format(toDate, 'dd-MM-yyyy')}`;

          exportExcel(data, fileName, {
            filterButtons: Array.from({ length: 6 }).map((_, index) =>
              [2, 3, 5].includes(index)
            ),
          });
        },
      });
  }
}

@Injectable({
  providedIn: 'root',
})
export class ProductBatchService extends PagingService_v2<Batch, ParamKey> {
  constructor() {
    super(`${environment.apiUrl}/api/Product/GetBatches`);
  }
}

@Injectable({
  providedIn: 'root',
})
export class ProductStockAuditService extends PagingService_v2<
  StockAudit,
  ParamKey
> {
  constructor() {
    super(`${environment.apiUrl}/api/Product/GetInventoryLogs`);
  }

  cancel(id: number, context?: HttpContext): Observable<unknown> {
    return this.http.put<unknown>(
      `${environment.apiUrl}/api/Product/CancelInventoryLog`,
      {},
      { params: { id }, context }
    );
  }
}
