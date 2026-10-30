import { inject, Injectable } from '@angular/core';
import { ChannelService } from '../services/channel.service';
import { SKIP_LOADING } from '@next/d-mat-component';
import { map, Observable } from 'rxjs';
import { Channel } from '../models/online-sales/channel';
import { Platform } from '../models/online-sales/platform';
import {
  DeliveryService,
  DeliveryServiceTrans,
  DeliveryStatus,
  DeliveryStatusTrans,
  InvoiceStatus,
  InvoiceStatusTrans,
} from '../models/transaction/invoice';
import { BrandService } from '../services/brand.service';
import {
  ProductStatus,
  ProductStatusTrans,
} from '../models/product/product-detail';
import { CategoryService } from '../services/category.service';
import { ProductService } from '../services/product.service';
import { SupplierService } from '../services/supplier.service';
import {
  SupplierStatus,
  SupplierStatusTrans,
} from '../models/partner/supplier';
import { PositionService } from '../services/position.service';
import { ProductPriceService } from '../services/product-price.service';
import { PriceType } from '../models/product/product-price';
import { HttpContext } from '@angular/common/http';
import { CompanyService } from '../services/company.service';
import { FinanceFundService } from '../services/finance-fund.service';
import {
  ReceiptStatus,
  ReceiptStatusTrans,
  ReceivedFromType,
  ReceivedFromTypeTrans,
} from '../models/transaction/receipt';
import {
  CustomerStatus,
  CustomerStatusTrans,
} from '../models/partner/customer';
import { CustomerService } from '../services/customer.service';
import {
  ImportStatus,
  ImportStatusTrans,
} from '../models/transaction/product-import';
import {
  PaidForType,
  PaidForTypeTrans,
  PaymentStatus,
  PaymentStatusTrans,
} from '../models/transaction/payment';
import { IOption, PageResult } from '@next.client/shared';
import { PaymentService } from '../services/payment.service';
import { ReceiptService } from '../services/receipt.service';
import { DeliveryPartnerService } from '../services/delivery-partner.service';
import {
  ProductConversionStatus,
  ProductConversionStatusTrans,
} from '../models/product/product-conversion';
import { PhototakBranchService } from '../services/phototak-branch.service';

@Injectable({
  providedIn: 'root',
})
export class SelectOptions {
  private readonly _channelService = inject(ChannelService);
  private readonly _brandService = inject(BrandService);
  private readonly _categoryService = inject(CategoryService);
  private readonly _productService = inject(ProductService);
  private readonly _supplierService = inject(SupplierService);
  private readonly _positionService = inject(PositionService);
  private readonly _productPriceService = inject(ProductPriceService);
  private readonly _companyService = inject(CompanyService);
  private readonly _fundService = inject(FinanceFundService);
  private readonly _customerService = inject(CustomerService);
  private readonly _paymentService = inject(PaymentService);
  private readonly _receiptService = inject(ReceiptService);
  private readonly _deliveryPartnerService = inject(DeliveryPartnerService);
  private readonly _phototakBranchService = inject(PhototakBranchService);

  channel(
    args: Record<string, string | boolean | number> = {},
    mapper?: (items$: Observable<Channel[]>) => Observable<IOption<Channel>[]>
  ) {
    return (
      startWith: string | null,
      pageIndex: number
    ): Observable<IOption[]> =>
      this._channelService
        .searchWithPaging(startWith, pageIndex, 10, args)
        .pipe(mapper ? mapper : this.mapItemsToOptions());
  }

  productPrice(productId: number) {
    return (
      startWith: string | null,
      pageIndex: number
    ): Observable<IOption[]> =>
      this._productPriceService
        .fetchPricesByProductId(
          productId,
          new HttpContext().set(SKIP_LOADING, true)
        )
        .pipe(this.mapItemsToOptions('typeName', 'typeId'));
  }

  brand = (
    startWith: string | null,
    pageIndex: number
  ): Observable<IOption[]> =>
    this._brandService
      .searchWithPaging(startWith, pageIndex, 10)
      .pipe(this.mapItemsToOptions());

  category = (
    startWith: string | null,
    pageIndex: number
  ): Observable<IOption[]> =>
    this._categoryService
      .searchWithPaging(startWith, pageIndex, 10)
      .pipe(this.mapItemsToOptions());

  product = (
    startWith: string | null,
    pageIndex: number
  ): Observable<IOption[]> =>
    this._productService
      .searchWithPaging(startWith, pageIndex, 10)
      .pipe(this.mapItemsToOptions());

  supplier = (
    startWith: string | null,
    pageIndex: number
  ): Observable<IOption[]> =>
    this._supplierService
      .searchWithPaging(startWith, pageIndex, 10)
      .pipe(this.mapItemsToOptions());

  customer = (
    startWith: string | null,
    pageIndex: number
  ): Observable<IOption[]> =>
    this._customerService
      .searchWithPaging(startWith, pageIndex, 10)
      .pipe(this.mapItemsToOptions());

  position = (
    startWith: string | null,
    pageIndex: number
  ): Observable<IOption[]> =>
    this._positionService
      .searchWithPaging(startWith, pageIndex, 10)
      .pipe(this.mapItemsToOptions());

  priceType = (
    startWith: string | null,
    pageIndex: number
  ): Observable<IOption<PriceType>[]> =>
    this._productPriceService
      .fetchPriceTypes(
        startWith,
        pageIndex,
        new HttpContext().set(SKIP_LOADING, true)
      )
      .pipe(
        map((pageResult: PageResult<PriceType>) => pageResult.data),
        this.mapItemsToOptions()
      );

  branch = (
    startWith: string | null,
    pageIndex: number
  ): Observable<IOption[]> =>
    this._companyService.fetchBranches(startWith, pageIndex).pipe(
      map((pageResult) => pageResult.data),
      this.mapItemsToOptions()
    );

  financeFund = (
    startWith: string | null,
    pageIndex: number
  ): Observable<IOption[]> =>
    this._fundService
      .searchWithPaging(startWith, pageIndex)
      .pipe(this.mapItemsToOptions());

  address = (
    startWith: string | null,
    pageIndex: number
  ): Observable<IOption[]> =>
    this._companyService
      .fetchAddresses(
        startWith,
        pageIndex,
        new HttpContext().set(SKIP_LOADING, true)
      )
      .pipe(
        map((pageResult) => pageResult.data),
        this.mapItemsToOptions()
      );

  bankAccount = (
    startWith: string | null,
    pageIndex: number
  ): Observable<IOption[]> =>
    this._companyService
      .fetchBankAccounts(
        startWith,
        pageIndex,
        new HttpContext().set(SKIP_LOADING, true)
      )
      .pipe(
        map((pageResult) => pageResult.data),
        this.mapItemsToOptions()
      );

  paymentType = (
    startWith: string | null,
    pageIndex: number
  ): Observable<IOption[]> =>
    this._paymentService
      .fetchPaymentTypes(
        startWith,
        pageIndex,
        new HttpContext().set(SKIP_LOADING, true)
      )
      .pipe(
        map((pageResult) => pageResult.data),
        this.mapItemsToOptions()
      );

  receiptType = (
    startWith: string | null,
    pageIndex: number
  ): Observable<IOption[]> =>
    this._receiptService
      .fetchReceiptTypes(
        startWith,
        pageIndex,
        new HttpContext().set(SKIP_LOADING, true)
      )
      .pipe(
        map((pageResult) => pageResult.data),
        this.mapItemsToOptions()
      );

  deliveryPartner = (
    startWith: string | null,
    pageIndex: number
  ): Observable<IOption[]> =>
    this._deliveryPartnerService
      .searchWithPaging(startWith, pageIndex)
      .pipe(this.mapItemsToOptions());

  phototakBranch = (
        startWith: string | null,
        pageIndex: number
    ): Observable<IOption[]> =>
        this._phototakBranchService
            .fetchOptions()
            .pipe(this.mapItemsToOptions('branchName', 'branchCode'));
      
  isComboProduct: IOption[] = [
    { value: true, text: 'Combo' },
    { value: false, text: $localize`:@@shared.label.product:Hàng hóa` },
  ];

  isSyncedProduct: IOption[] = [
    { value: true, text: $localize`:@@product.isSynced.true:Đã liên kết` },
    { value: false, text: $localize`:@@product.isSynced.false:Chưa liên kết` },
  ];

  productStatus = this.mapEnumToOptions(ProductStatus, ProductStatusTrans);

  platform = this.mapEnumToOptions(Platform).map((o) =>
    o.value === Platform.DirectSales
      ? {
          value: 'DirectSale',
          text: $localize`:@@platform.directSales:Bán trực tiếp`,
        }
      : o
  );

  invoiceStatus = this.mapEnumToOptions(InvoiceStatus, InvoiceStatusTrans);

  customerStatus = this.mapEnumToOptions(CustomerStatus, CustomerStatusTrans);

  supplierStatus = this.mapEnumToOptions(SupplierStatus, SupplierStatusTrans);

  deliveryStatus = this.mapEnumToOptions(DeliveryStatus, DeliveryStatusTrans);

  deliveryService = this.mapEnumToOptions(
    DeliveryService,
    DeliveryServiceTrans
  );

  productImport = this.mapEnumToOptions(ImportStatus, ImportStatusTrans);

  paymentStatus = this.mapEnumToOptions(PaymentStatus, PaymentStatusTrans);

  paidForType = this.mapEnumToOptions(PaidForType, PaidForTypeTrans);

  receiptStatus = this.mapEnumToOptions(ReceiptStatus, ReceiptStatusTrans);

  receivedFromType = this.mapEnumToOptions(
    ReceivedFromType,
    ReceivedFromTypeTrans
  );

  productConversionStatus = this.mapEnumToOptions(
    ProductConversionStatus,
    ProductConversionStatusTrans
  );

  //#region Private methods
  private mapItemsToOptions<T extends Record<string, any>>(
    textKey: string = 'name',
    valueKey: string = 'id'
  ): (response$: Observable<T[]>) => Observable<IOption<T>[]> {
    return (response$: Observable<T[]>) =>
      response$.pipe(
        map((items: T[]) =>
          items.map(
            (i) =>
              ({ text: i[textKey], value: i[valueKey], ref: i } as IOption<T>)
          )
        )
      );
  }

  private mapEnumToOptions<T extends Record<string, string | number>>(
    enumObj: T,
    textMap?: Record<T[keyof T], string>
  ): IOption[] {
    const isNumberEnum = Object.values(enumObj).some(
      (val) => typeof val === 'number'
    );

    return Object.entries(enumObj)
      .filter(([key]) => isNaN(Number(key)))
      .map(([key, value]) => ({
        value: isNumberEnum ? Number(value) : value,
        text: textMap?.[value as T[keyof T]] ?? key,
      }));
  }
  //#endregion
}
