export enum ReturnImportStatus {
  Completed = 1, //Hoàn thành,
  Cancelled = 2, //Đã hủy,
}

export const ReturnImportStatusTrans: Record<
  ReturnImportStatus | string,
  string
> = {
  [ReturnImportStatus.Completed]: $localize`:@@shared.status.completed:Hoàn thành`,
  [ReturnImportStatus.Cancelled]: $localize`:@@shared.status.cancelled:Đã hủy`,
};

export type ReturnImport = {
  id: number;
  code?: string;
  importId: number;
  importCode?: string;
  createdTime: Date;
  createdBy?: string;
  status: ReturnImportStatus;
  note?: string;

  discount?: number;
  returnAmount?: number;

  products: ReturnImportProduct[];
}

export type ReturnImportProduct = {
  batchCode: string;
  productCode: string;
  productName: string;
  quantity: number;
  returnQuantity: number;
  returnPrice: number;
}
