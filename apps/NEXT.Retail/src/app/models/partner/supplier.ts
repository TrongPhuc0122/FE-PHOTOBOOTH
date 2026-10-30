export type Supplier = {
  id: number;
  name: string;
  code: string;
  status: SupplierStatus;
  address: string;
  phoneNumber?: string;
  note?: string;
  createdTime: Date;
  createdBy: string;
  debt: number;
  purchase?: number;
};

export enum SupplierStatus {
  Active = 1,
  Inactive = 2,
}

export const SupplierStatusTrans: Record<SupplierStatus | string, string> = {
  [SupplierStatus.Active]: $localize`:@@shared.status.active:Đang hoạt động`,
  [SupplierStatus.Inactive]: $localize`:@@shared.status.inactive:Ngừng hoạt động`,
};
