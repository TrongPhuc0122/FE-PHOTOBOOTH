import { PaymentMethod } from "@next.client/shared";

export type DetailInvoice = {
    boothId: string;
    infor: BasicInfor;
    payment: PaymentDetail;
    createAt: string;
}

export type BasicInfor = {
    invoiceId: number;
    invoiceCode: string;
    branchCode: string;
    boothName: string;
}

export type PaymentDetail = {
    price: number;
    voucherCode?: string;
    discountPercent?: number;
    finalPrice: number;
    paymentMethod: PaymentMethod;
}