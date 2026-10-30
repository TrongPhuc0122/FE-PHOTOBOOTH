
export type Notification = {
  id: number;
  createdBy: string;
  createdTime: Date;
  content: string;
  voucherCode: string;
  amount: number;
  type: VoucherType;
  priority: NotificationPriority;
};

export enum NotificationPriority {
  Low = 1,
  Medium = 2,
  High = 3,
}

export enum VoucherType {
  Invoice = 1,
  Import = 2,
  Payment = 3,
  Receipt = 4,
  InvoiceReturn = 5,
  ImportReturn = 6,
}
