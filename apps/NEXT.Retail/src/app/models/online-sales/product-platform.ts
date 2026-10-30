import { Platform } from './platform';

export type ProductPlatform = {
  platformProductId: number;
  platformProductName: string;
  platform: Platform;
  shopName: string;
  sku: string;
  quantity?: number;
  unitPrice?: number;
  productName?: string;
  status?: boolean;
  productImage?: number;
  isSynced?: boolean;
};
