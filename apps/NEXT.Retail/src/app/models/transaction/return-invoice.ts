export enum ReturnInvoiceStatus {
  Completed = 1, // Hoàn thành
  Cancelled = 2, // Đã hủy
}

export const ReturnInvoiceStatusTrans: Record<
  ReturnInvoiceStatus | string,
  string
> = {
  [ReturnInvoiceStatus.Completed]: $localize`:@@shared.status.completed:Hoàn thành`,
  [ReturnInvoiceStatus.Cancelled]: $localize`:@@shared.status.cancelled:Đã hủy`,
};

export type ReturnInvoice = {
  id: number;
  code?: string;
  invoiceId: number;
  invoiceCode?: string;
  createdTime: Date;
  createdBy?: string;
  status: ReturnInvoiceStatus;
  note?: string;

  products: ReturnInvoiceProduct[];

  returnAmount?: number;
};

export type ReturnInvoiceProduct = {
  productCode: string;
  productName: string;
  quantity: number;
  returnQuantity: number;
};
