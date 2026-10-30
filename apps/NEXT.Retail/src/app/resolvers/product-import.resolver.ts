import { ResolveFn } from '@angular/router';
import { ProductImport } from '../models/transaction/product-import';
import { finalize, forkJoin, map } from 'rxjs';
import { ProductImportService } from '../services/product-import.service';
import { inject } from '@angular/core';
import { ParamKey } from '../models/shared/param-key';
import {
  getNormalizedDateRangeParam,
  timeRangeOptions,
} from '../utils/common-utils';
import { ResolvedPagedData } from '@next.client/shared';

export const productImportResolver: ResolveFn<
  ResolvedPagedData<
    ProductImport,
    { amount: number; discount: number; amountPaid: number }
  >
> = (route, state) => {
  const service = inject(ProductImportService);

  const code = route.queryParams['code'] || route.paramMap.get('code');

  if (code) {
    return resolveByCode(service, code);
  }

  service.patchParams(
    getNormalizedDateRangeParam(timeRangeOptions()[3].value)!
  );

  return forkJoin({
    pageResult: service.fetch(),
    totalValue: service.fetchTotalValue(),
  });
};

const resolveByCode = (service: ProductImportService, code: string) => {
  return service.fetchBySearchText(code).pipe(
    finalize(() => service.clearParams(ParamKey.Search)),
    map((pageResult) => ({
      pageResult: pageResult,
      totalValue: {
        amount: pageResult.data[0].amount,
        discount: pageResult.data[0].discount!,
        amountPaid: pageResult.data[0].amountPaid,
      },
    }))
  );
};
