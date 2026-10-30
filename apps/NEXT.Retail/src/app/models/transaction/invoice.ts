import { Branch } from '../company/branch';
import { Customer } from '../partner/customer';
import { Price } from '../product/product-price';

export enum InvoiceStatus {
  Unpaid = 1, //Chờ thanh toán
  Pending = 2, //Phiếu tạm
  Processing = 3, //Đang xử lý
  InTransit = 4, //Đang giao hàng
  Completed = 5, //Hoàn thành
  Cancelled = 6, //Đã hủy
  Returned = 7, //Hoàn đơn
  Imported = 8, //Đã nhập hàng hoàn
}

export const InvoiceStatusTrans: Record<InvoiceStatus | string, string> = {
  [InvoiceStatus.Unpaid]: $localize`:@@invoice.status.unpaid:Chờ thanh toán`,
  [InvoiceStatus.Pending]: $localize`:@@shared.status.pending:Phiếu tạm`,
  [InvoiceStatus.Processing]: $localize`:@@shared.status.processing:Đang xử lý`,
  [InvoiceStatus.InTransit]: $localize`:@@shared.status.inTransit:Đang giao hàng`,
  [InvoiceStatus.Completed]: $localize`:@@shared.status.completed:Hoàn thành`,
  [InvoiceStatus.Cancelled]: $localize`:@@shared.status.cancelled:Đã hủy`,
  [InvoiceStatus.Returned]: $localize`:@@shared.status.returned:Hoàn đơn`,
  [InvoiceStatus.Imported]: $localize`:@@shared.status.imported:Đã nhập hàng hoàn`,
};

export type Invoice = {
  id: number;
  code: string;
  createdTime: Date;
  createdBy?: string;
  deliveryStatus: DeliveryStatus;
  status: InvoiceStatus;
  amount: number;
  branchId: number;
  branch: Branch;
  customerName?: string;
  shippingFeeDiff?: number;
  serviceFee?: number;
  discount: number;
  amountPaid: number;
  cost: number;
};

export interface InvoiceDetail extends Invoice {
  products: InvoiceProduct[];
  customerId?: number;
  customer?: Customer;
  discountBy: '$' | '%';
  note?: string;

  billOfLading?: BillOfLading;
  shop: string;
  platform: string;
}

export type InvoiceProduct = {
  id?: number;
  invoiceId: number;
  productName: string;
  productCode: string;
  priceId?: number;
  priceName?: string;
  prices: Price[];
  note?: string;
  discount: number;
  discountBy: '%' | '$';
  quantity: number;
  unitPrice: number;
  combo: InvoiceProduct[];
};

export interface InvoiceProductOption extends InvoiceProduct {
  image?: string;
  stock?: number;
}

export type BillOfLading = {
  id: number;
  code: string;
  createdTime: Date;
  updatedTime?: Date;
  deliveryPartner: string;
  customerCode: string;
  invoiceCode: string;
  status: DeliveryStatus;
  weight?: number;
  weightUnit?: string;
  deliveryService: DeliveryService;
  deliveryTime?: Date;
  serviceFee?: number;
  address: string;
  isCOD: boolean;
  codFee?: number;
  deliveryNote?: string;
  note?: string;
  platform: string;

  fromPhoneNumber: string;
  fromAddress: string;
  toPhoneNumber: string;
  toAddress: string;
};

export enum DeliveryService {
  Standard = 1, // Giao thường
  Fast = 2, // Giao nhanh,
  SameDay = 3, // Giao trong ngày
}

export const DeliveryServiceTrans: Record<DeliveryService | string, string> = {
  [DeliveryService.Standard]: $localize`:@@delivery.service.standard:Giao thường`,
  [DeliveryService.Fast]: $localize`:@@delivery.service.fast:Giao nhanh`,
  [DeliveryService.SameDay]: $localize`:@@delivery.service.sameDay:Giao trong ngày`,
};

export enum DeliveryStatus {
  Processing = 1, //  Đang xử lý
  InTransit = 2, // Đang giao hàng
  Delivered = 3, // Giao hàng thành công
  Cancelled = 4, // Đã hủy
  Returned = 5, // Hoàn đơn
  Failed = 6, // Giao không thành công,
  CancelledWithRestock = 8, //Đã hủy và đã nhập hàng hoàn
}

export const DeliveryStatusTrans: Record<DeliveryStatus | string, string> = {
  [DeliveryStatus.Processing]: $localize`:@@shared.status.processing:Đang xử lý`,
  [DeliveryStatus.InTransit]: $localize`:@@shared.status.inTransit:Đang giao hàng`,
  [DeliveryStatus.Delivered]: $localize`:@@delivery.status.delivered:Đã giao`,
  [DeliveryStatus.Cancelled]: $localize`:@@shared.status.cancelled:Đã hủy`,
  [DeliveryStatus.Returned]: $localize`:@@shared.status.returned:Hoàn đơn`,
  [DeliveryStatus.Failed]: $localize`:@@delivery.status.failed:Giao không thành công`,
  [DeliveryStatus.CancelledWithRestock]: $localize`:@@delivery.status.cancelled:Đã hủy`,
};
