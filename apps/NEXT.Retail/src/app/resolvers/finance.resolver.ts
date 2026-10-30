import { ResolveFn } from '@angular/router';
import { FinanceFund } from '../models/transaction/finance-fund';
import { FinanceFundService } from '../services/finance-fund.service';
import { inject } from '@angular/core';
import { Payment } from '../models/transaction/payment';
import { PaymentService } from '../services/payment.service';
import { Receipt } from '../models/transaction/receipt';
import { ReceiptService } from '../services/receipt.service';
import { finalize, forkJoin, map } from 'rxjs';
import { ParamKey } from '../models/shared/param-key';
import { ResolvedPagedData } from '@next.client/shared';

export const financeFundResolver: ResolveFn<
  ResolvedPagedData<FinanceFund, { amount: number }>
> = (route, state) => {
  const service = inject(FinanceFundService);

  return forkJoin({
    pageResult: service.fetch(),
    totalValue: service.fetchTotalValue(),
  });
};

export const paymentResolver: ResolveFn<
  ResolvedPagedData<Payment, { amount: number }>
> = (route, state) => {
  const service = inject(PaymentService);

  const code = route.queryParams['code'] || route.paramMap.get('code');

  if (code)
    return service.fetchBySearchText(code).pipe(
      finalize(() => service.clearParams(ParamKey.Search)),
      map((pageResult) => ({
        pageResult: pageResult,
        totalValue: {
          amount: pageResult.data[0].amount,
        },
      }))
    );

  return forkJoin({
    pageResult: service.fetch(),
    totalValue: service.fetchTotalValue(),
  });
};

export const receiptListResolver: ResolveFn<
  ResolvedPagedData<Receipt, { amount: number }>
> = (route, state) => {
  const service = inject(ReceiptService);

  const code = route.queryParams['code'] || route.paramMap.get('code');

  if (code)
    return service.fetchBySearchText(code).pipe(
      finalize(() => service.clearParams(ParamKey.Search)),
      map((pageResult) => ({
        pageResult: pageResult,
        totalValue: {
          amount: pageResult.data[0].amount,
        },
      }))
    );

  return forkJoin({
    pageResult: service.fetch(),
    totalValue: service.fetchTotalValue(),
  });
};
