import { Customer } from '../partner/customer';
import { Supplier } from '../partner/supplier';
import { BankAccount } from './bank-account';
import { FinanceFund } from './finance-fund';
import { VoucherFile } from './voucher-file';

export type Receipt = {
  id: number;
  code: string;
  note?: string;
  amount: number;
  createdTime: Date;
  updatedTime?: Date;
  createdBy: string;
  status: ReceiptStatus;

  typeId: number;
  type: ReceiptType;

  toFundId: number;
  toFund: FinanceFund;

  receivedFromId: number;
  receivedFrom: BankAccount | Customer | Supplier | FinanceFund;
  receivedFromType: ReceivedFromType;

  voucherFiles: VoucherFile[];
}

export enum ReceiptStatus {
  Completed = 1, // Hoàn thành
  Cancelled = 2, // Đã hủy
}

export const ReceiptStatusTrans: Record<ReceiptStatus | string, string> = {
  [ReceiptStatus.Completed]: $localize`:@@shared.status.completed:Hoàn thành`,
  [ReceiptStatus.Cancelled]: $localize`:@@shared.status.cancelled:Đã hủy`,
};

export type ReceiptType = {
  id: number;
  name: string;
  isSystem: boolean;
  key?: string;
  isAccounted: boolean; //co hach toan vao ket qua kinh doanh hay khong?
}

export enum ReceivedFromType {
  Customer = 1, // Khách hàng
  Supplier = 2, // Nhà cung cấp
  FinanceFund = 3, // Sổ quỹ
  // Platform = 4
  Other = 5, // Khác
}

export const ReceivedFromTypeTrans: Record<ReceivedFromType | string, string> =
  {
    [ReceivedFromType.Customer]: $localize`:@@shared.label.customer:Khách hàng`,
    [ReceivedFromType.Supplier]: $localize`:@@shared.label.supplier:Nhà cung cấp`,
    [ReceivedFromType.FinanceFund]: $localize`:@@shared.label.fund:Sổ quỹ`,
    [ReceivedFromType.Other]: $localize`:@@shared.label.other:Khác`,
  };
