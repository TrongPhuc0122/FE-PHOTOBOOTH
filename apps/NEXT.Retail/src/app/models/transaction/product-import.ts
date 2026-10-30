import { Supplier } from '../partner/supplier';
import { Product } from '../product/product-detail';

export enum ImportStatus {
  Completed = 1, // Hoàn thành
  Cancelled = 2, // Đã hủy
  Returned = 3, // Hoàn hàng
}

export const ImportStatusTrans: Record<ImportStatus | string, string> = {
  [ImportStatus.Completed]: $localize`:@@shared.status.completed:Hoàn thành`,
  [ImportStatus.Cancelled]: $localize`:@@shared.status.cancelled:Đã hủy`,
  [ImportStatus.Returned]: $localize`:@@productImport.status.returned:Hoàn hàng`,
};

export type ProductImport = {
  id: number;
  code: string;
  createdTime: Date;
  createdBy: string;
  status: ImportStatus;
  discount: number;
  discountBy: '$' | '%';
  amount: number;
  vat: number;
  otherCost: number;
  amountPaid: number;
  note?: string;
  products: BatchProduct[];

  supplierId: number;
  supplier: Supplier;
};

export type BatchProduct = {
  code?: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  discountBy: '$' | '%';
  amount: number;
  vat: number;
  note?: string;
  expiryDate?: Date;

  productId: number;
  product: Product;
}

export interface BatchProductOption extends BatchProduct {
  image: number | undefined;
  stock: number;
}

export interface Batch extends BatchProduct {
  importId: number;
  importCode: string;
  inventoryQuantity: number;
  cost: number;
  total: number;
  createdTime: Date;
}
