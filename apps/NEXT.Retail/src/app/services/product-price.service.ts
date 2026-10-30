import { inject, Injectable, LOCALE_ID } from '@angular/core';
import {
  Price,
  PriceType,
  ProductPrice,
} from '../models/product/product-price';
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
import { format } from 'date-fns';

@Injectable({
  providedIn: 'root',
})
export class ProductPriceService extends PagingService_v2<
  ProductPrice,
  ParamKey
> {
  private readonly _notification = inject(DNotification);
  private _localeId = inject(LOCALE_ID);

  constructor() {
    super(`${environment.apiUrl}/api/ProductPrice/GetProductPrices`);
  }

  exportExcel(): void {
    const params = this.httpParams()
      .set(ParamKey.PageIndex, 0)
      .set(ParamKey.PageSize, 999999);

    this.http
      .get<PageResult<ProductPrice>>(this.fetchUrl, {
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
          const data = pageResult.data
            .flatMap((product) =>
              (product.prices || []).map((p) => ({
                code: product.code,
                name: product.name,
                priceName: p.typeName,
                price: p.price,
              }))
            )
            .map((product) => ({
              [$localize`:@@product.label.code:Mã hàng`]: {
                text: product.code,
                hyperlink: `${window.location.origin}${
                  environment.production ? `/${this._localeId}` : ''
                }/product/list/${product.code}`,
              },
              [$localize`:@@product.label.name:Tên hàng`]: product.name,
              [$localize`:@@shared.label.priceType:Bảng giá`]:
                product.priceName,
              [$localize`:@@shared.label.sellingPrice:Giá bán`]: product.price,
            }));

          console.log(data)

          const fileName =
            $localize`:@@productPrice.file.name:Bảng giá hàng hóa` +
            `_${format(new Date(), 'dd-MM-yyyy_HHmmss')}`;

          exportExcel(data, fileName, {
            filterButtons: [false, true, true, false],
          });
        },
      });
  }

  fetchPricesByProductId(
    productId: number,
    context?: HttpContext
  ): Observable<Price[]> {
    return this.http.get<Price[]>(
      `${environment.apiUrl}/api/ProductPrice/GetPrices`,
      { params: { productId }, context }
    );
  }

  fetchByBarcode(
    code: string,
    context?: HttpContext
  ): Observable<ProductPrice> {
    return this.http.get<ProductPrice>(
      `${environment.apiUrl}/api/ProductPrice/GetByBarcode`,
      { params: { code }, context }
    );
  }

  create(
    body: {
      typeId: number;
      productCode: string;
      price: number;
    },
    context?: HttpContext
  ): Observable<Price> {
    return this.http.put<Price>(
      `${environment.apiUrl}/api/ProductPrice/UpdatePrice`,
      body,
      { context }
    );
  }

  update(
    id: number,
    body: {
      price: number;
    },
    context?: HttpContext
  ): Observable<Price> {
    return this.http.put<Price>(
      `${environment.apiUrl}/api/ProductPrice/UpdatePrice`,
      { id, ...body },
      { context }
    );
  }

  delete(id: number, context?: HttpContext): Observable<unknown> {
    return this.http.put<unknown>(
      `${environment.apiUrl}/api/ProductPrice/DeletePrice`,
      {},
      { params: { id }, context }
    );
  }

  //#region Price type
  fetchPriceTypes(
    startWith: string | null,
    pageIndex: number,
    context?: HttpContext
  ): Observable<PageResult<PriceType>> {
    return this.http.get<PageResult<PriceType>>(
      `${environment.apiUrl}/api/ProductPrice/GetTypes`,
      {
        params: {
          [ParamKey.Search]: startWith || '',
          [ParamKey.PageIndex]: pageIndex,
          [ParamKey.PageSize]: 99,
        },
        context,
      }
    );
  }

  createType(
    body: { name: string; description: string },
    context?: HttpContext
  ): Observable<PriceType> {
    return this.http.post<PriceType>(
      `${environment.apiUrl}/api/ProductPrice/AddType`,
      body,
      { context }
    );
  }

  updateType(
    id: number,
    body: { name: string; description: string },
    context?: HttpContext
  ): Observable<PriceType> {
    return this.http.put<PriceType>(
      `${environment.apiUrl}/api/ProductPrice/UpdateType`,
      { id, ...body },
      { context }
    );
  }

  deleteType(id: number, context?: HttpContext): Observable<unknown> {
    return this.http.delete<unknown>(
      `${environment.apiUrl}/api/ProductPrice/DeleteType`,
      { params: { id }, context }
    );
  }
  //#endregion
}
