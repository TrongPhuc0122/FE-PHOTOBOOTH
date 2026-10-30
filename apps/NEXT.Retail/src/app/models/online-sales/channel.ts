import { Branch } from '../company/branch';
import { Platform } from './platform';

export type Channel = {
  id: number;
  platform: Platform | undefined;
  name: string | undefined;
  branchId: number;
  branch?: Branch;
  status: ChannelStatus;
  code: string;
  shopId: string | undefined;
  enableQuantityUpdate: boolean;
  autoImportReturn: boolean;
  amount: number;
  financeFundId: number | undefined;
  financeFundName: string | undefined;
}

export enum ChannelStatus {
  Active = 1, // Đang hoạt động
  Inactive = 2, // Ngưng hoạt động
  Expired = 3, // Hết hạn
}

export const ChannelStatusTrans: Record<ChannelStatus | string, string> = {
  [ChannelStatus.Active]: $localize`:@@shared.status.active:Đang hoạt động`,
  [ChannelStatus.Inactive]: $localize`:@@shared.status.inactive:Ngừng hoạt động`,
  [ChannelStatus.Expired]: $localize`:@@shared.status.expired:Hết hạn`,
};
