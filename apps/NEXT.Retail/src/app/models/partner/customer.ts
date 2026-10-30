export type Customer = {
  id: number;
  name: string;
  code: string;
  status: CustomerStatus;
  address?: string;
  phoneNumber?: string;
  email?: string;
  note?: string;
  createdTime: Date;
  createdBy?: string;
  debt: number;
  revenue?: number;
};

export enum CustomerStatus {
  Active = 1,
  Inactive = 2,
}

export const CustomerStatusTrans: Record<CustomerStatus | string, string> = {
  [CustomerStatus.Active]: $localize`:@@shared.status.active:Đang hoạt động`,
  [CustomerStatus.Inactive]: $localize`:@@shared.status.inactive:Ngừng hoạt động`,
};
