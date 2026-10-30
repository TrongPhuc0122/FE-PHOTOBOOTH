export type Transaction = {
    voucherId: number;
    voucherCode: string;
    createdTime: Date;
    createdBy: string;
    status: boolean // False - Payment, True - Receipt
    type: string;
    amount: string;
    transactionPerson: string;
}