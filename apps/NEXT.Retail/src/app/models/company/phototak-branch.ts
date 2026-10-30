import { QueryParameters, Status } from "@next.client/shared";

export type PhototakBranch = {
    infor: BranchBasicInfor;
    branchCode: string;
    managerName: string;
    creator: string | null;
    address: string;
    phoneNumber: string;
    status: Status;
    createAt: string;
    totalBooths: number;
    activeBooths: number;
    monthlyRevenue: number;
}

export type BranchBasicInfor = {
    id: number;
    branchName: string;
}

export interface BranchQueryParameters extends QueryParameters{
    status?: Status;
}

export interface BranchOptionDto {
  branchCode: string;
  branchName: string;
}