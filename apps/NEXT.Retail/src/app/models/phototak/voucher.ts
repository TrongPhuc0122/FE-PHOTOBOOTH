import { usedStatus } from "@next.client/shared";

export type Voucher = {
    infor: VoucherBasicInfor;
    /** Chi nhánh áp dụng; rỗng = mọi chi nhánh. */
    branches: VoucherBranch[];
    branchCodes?: string[];
    purpose: string;
    startDate: string;
    endDate?: string;
    usageLimit?: number;
    usageCount: number;
    beUsed: usedStatus;
    creator: string;
}

export type VoucherBranch = {
    branchCode: string;
    branchName: string;
}

export type VoucherBasicInfor = {
    voucherId: number;
    voucherCode: string;
    discountPercent: number;
}