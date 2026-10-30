export type PhototakInvoice = {
    infor: InvoiceBasicInfor;
    voucherCode?: string;
    invoiceCode: string;
    createdAt: string;
}

export type InvoiceBasicInfor = {
    price: number;
    discountPercent: number;
    finalPrice: number;
}