import { ResolveFn } from '@angular/router';
import { StockReportService } from '../services/stock-report.service';
import { inject } from '@angular/core';
import { ProductStock } from '../models/product/product-stock';
import { ResolvedPagedData, StorageService } from '@next.client/shared';
import { Sort } from '@angular/material/sort';
import { finalize, forkJoin } from 'rxjs';
import { ParamKey } from '../models/shared/param-key';
import { INVENTORY_SORT_KEY } from '../utils/constants';

export const inventoryReportResolver: ResolveFn<
  ResolvedPagedData<
    ProductStock,
    {
      total: number;
      initialInventory: number;
      importQuantity: number;
      importAmount: number;
      exportQuantity: number;
      exportAmount: number;
      stockQuantity: number;
      stockAmount: number;
    }
  >
> = (route, state) => {
  const service = inject(StockReportService);
  const storage = inject(StorageService);

  const code = route.queryParams['code'] || route.paramMap.get('code');

  const { sort, direction } = route.queryParams;
  const activatedSort =
    sort && direction
      ? { active: sort, direction }
      : storage.getItem<Sort>(INVENTORY_SORT_KEY);

  let pageResult$;

  if (code) {
    pageResult$ = service
      .fetchBySearchText(code)
      .pipe(finalize(() => service.clearParams(ParamKey.Search)));
  } else if (activatedSort) {
    pageResult$ = service.fetchBySort(
      activatedSort.active,
      activatedSort.direction
    );
  } else {
    pageResult$ = service.fetch();
  }

  return forkJoin({
    pageResult: pageResult$,
    totalValue: service.fetchTotalValue(),
  });
};
