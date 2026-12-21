/** PaymentStatus của backend (Shared/PaymentStatus.cs). */
export enum PaymentStatus {
  Created = 1,
  Pending = 2,
  Paid = 3,
  Failed = 4,
  Expired = 5,
  Cancelled = 6,
}

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  [PaymentStatus.Created]: 'Mới tạo',
  [PaymentStatus.Pending]: 'Chờ thanh toán',
  [PaymentStatus.Paid]: 'Đã thanh toán',
  [PaymentStatus.Failed]: 'Thất bại',
  [PaymentStatus.Expired]: 'Hết hạn',
  [PaymentStatus.Cancelled]: 'Đã huỷ',
};

/** PaymentFEDto (GET /api/Payment). Ngày dạng "dd/MM/yyyy HH:mm:ss". */
export type Payment = {
  paymentId: number;
  boothName: string;
  boothId: string;
  boothPaymentId: number;
  amount: number;
  status: PaymentStatus;
  message?: string | null;
  recieveAt: string;
  createAt: string;
};
