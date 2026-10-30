import { Customer } from '../partner/customer';
import { Supplier } from '../partner/supplier';
import { BankAccount } from './bank-account';
import { FinanceFund } from './finance-fund';
import { VoucherFile } from './voucher-file';

export type Payment = {
  id: number;
  code: string;
  note?: string;
  amount: number;
  createdTime: Date;
  updatedTime?: Date;
  createdBy: string;
  status: PaymentStatus;

  typeId: number;
  type: PaymentType;

  fromFundId: number;
  fromFund: FinanceFund;

  paidForId: number;
  paidFor: BankAccount | Supplier | Customer | FinanceFund;
  paidForType: PaidForType;

  voucherFiles: VoucherFile[];
};

export enum PaymentStatus {
  Completed = 1, // Hoàn thành
  Cancelled = 2, // Đã hủy
}

export const PaymentStatusTrans: Record<PaymentStatus | string, string> = {
  [PaymentStatus.Completed]: $localize`:@@shared.status.completed:Hoàn thành`,
  [PaymentStatus.Cancelled]: $localize`:@@shared.status.cancelled:Đã hủy`,
};

export type PaymentType = {
  id: number;
  name: string;
  isSystem: boolean;
  key?: string;
  isAccounted: boolean; //co hach toan vao ket qua kinh doanh hay khong?
}

export enum PaidForType {
  Customer = 1, // Khách hàng
  Supplier = 2, // Nhà cung cấp
  FinanceFund = 3, // Sổ quỹ
  Other = 4, // Khác
}

export const PaidForTypeTrans: Record<PaidForType | string, string> = {
  [PaidForType.Customer]: $localize`:@@shared.label.customer:Khách hàng`,
  [PaidForType.Supplier]: $localize`:@@shared.label.supplier:Nhà cung cấp`,
  [PaidForType.FinanceFund]: $localize`:@@shared.label.fund:Sổ quỹ`,
  [PaidForType.Other]: $localize`:@@shared.label.other:Khác`,
};
