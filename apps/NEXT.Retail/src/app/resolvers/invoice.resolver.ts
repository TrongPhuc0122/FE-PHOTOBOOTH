import { ResolveFn } from '@angular/router';
import { InvoiceService } from '../services/invoice.service';
import { Invoice } from '../models/transaction/invoice';
import { inject } from '@angular/core';
import { finalize, forkJoin, map } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { ParamKey } from '../models/shared/param-key';
import {
  getNormalizedDateRangeParam,
  timeRangeOptions,
} from '../utils/common-utils';
import { ResolvedPagedData } from '@next.client/shared';

export const invoiceResolver: ResolveFn<
  ResolvedPagedData<
    Invoice,
    {
      amount: number;
      discount: number;
      amountPaid: number;
      shippingFeeDiff: number;
      serviceFee: number;
    }
  >
> = (route, state) => {
  const service = inject(InvoiceService);
  const user = inject(AuthService).user();

  const code = route.queryParams['code'] || route.paramMap.get('code');

  if (code) {
    return resolveByCode(service, code);
  }

  const id = route.queryParams['id'];

  if (id) {
    return resolveById(service, id);
  }

  const userBranch = user?.branch!;
  const branchOption = {
    text: userBranch.name,
    value: userBranch.id,
    ref: userBranch,
  };

  service.setParam(ParamKey.Branches, branchOption.value, [branchOption]);

  service.patchParams(
    getNormalizedDateRangeParam(timeRangeOptions()[3].value)!
  );

  return forkJoin({
    pageResult: service.fetch(),
    totalValue: service.fetchTotalValue(),
  });
};

const resolveByCode = (service: InvoiceService, code: string) => {
  return service.fetchBySearchText(code).pipe(
    finalize(() => service.clearParams(ParamKey.Search)),
    map((pageResult) => ({
      pageResult: pageResult,
      totalValue: {
        amount: pageResult.data[0].amount,
        discount: pageResult.data[0].discount,
        amountPaid: pageResult.data[0].amountPaid!,
        shippingFeeDiff: pageResult.data[0].shippingFeeDiff!,
        serviceFee: pageResult.data[0].serviceFee!,
      },
    }))
  );
};

const resolveById = (service: InvoiceService, id: number) => {
  return service.fetchById(id).pipe(
    map((invoice) => ({
      pageResult: {
        data: [invoice],
        index: 1,
        pageSize: service.params()[ParamKey.PageSize] as number,
        totalCount: 1,
        totalPages: 1,
      },
      totalValue: {
        amount: invoice.amount,
        discount: invoice.discount,
        amountPaid: invoice.amountPaid,
        shippingFeeDiff: invoice.shippingFeeDiff!,
        serviceFee: invoice.serviceFee!,
      },
    }))
  );
};
