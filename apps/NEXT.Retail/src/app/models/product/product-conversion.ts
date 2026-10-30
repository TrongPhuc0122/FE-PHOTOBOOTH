export type ProductConversion = {
  id: number;
  code: string;
  createdTime: Date;
  createdBy: string;
  note?: string;
  importAmount: number;
  exportAmunt: number;
  status: ProductConversionStatus;
  products: ProductConversionItem[];
};

export type ProductConversionItem = {
  id: number;
  productId: number;
  productCode: string;
  productName: string;
  quantity: number;
  unitCost: number;
};

export enum ProductConversionStatus {
  Completed = 1,
  Cancelled = 2,
}

export const ProductConversionStatusTrans: Record<
  ProductConversionStatus | string,
  string
> = {
  [ProductConversionStatus.Completed]: $localize`:@@shared.status.completed:Hoàn thành`,
  [ProductConversionStatus.Cancelled]: $localize`:@@shared.status.cancelled:Đã hủy`,
};
