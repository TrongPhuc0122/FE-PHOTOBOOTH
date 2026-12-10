import { Status } from "@next.client/shared";

export type Booth = {
    infor: BoothBasicInfor;
    boothIp: string;
    branchId: number;
    branchName: string;
    branchCode: string;
    creator: string | null;
    brand: string;
    status: Status;
    paperCount: number;
    paperMax: number;
    ribbonCount:number;
    ribbonMax: number;
    monthlyRevenue: number;
}

export type BoothBasicInfor = {
    boothId: string;
    boothName: string;
}

export type BoothError = {
    errorId: number;
    errorCode: string;
    cause: string;
    solution?: string;
    resolvedBy?: string;
    isFixed: boolean;
    createAt: string; 
}

export type BoothOptionsDto = {
    boothId: string;
    boothName: string;
    branchName: string;
    branchCode: string;
}