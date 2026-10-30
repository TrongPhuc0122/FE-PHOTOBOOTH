import { usedStatus } from "@next.client/shared";

export type Voucher = {
    infor: VoucherBasicInfor;
    branchCode?: string;
    purpose: string;
    startDate: string;
    endDate?: string;
    usageLimit?: number;
    usageCount: number;
    beUsed: usedStatus;
    creator: string;
}

export type VoucherBasicInfor = {
    voucherId: number;
    voucherCode: string;
    discountPercent: number;
}