import { Platform } from '../online-sales/platform';

export type Statement = {
  type: StatementType;
  amount: number;
  platform: Platform;
  createdTime: Date;
  invoiceCode: string;
  statementId: string;
}

export enum StatementType {
  Withdrawal = 'WITHDRAWAL',
  Settle = 'SETTLE',
}
