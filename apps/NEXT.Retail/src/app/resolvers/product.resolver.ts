import { ResolveFn } from '@angular/router';
import { Product } from '../models/product/product-detail';
import { ProductService } from '../services/product.service';
import { inject } from '@angular/core';
import { finalize, forkJoin, map } from 'rxjs';
import { Sort } from '@angular/material/sort';
import { ResolvedPagedData, StorageService } from '@next.client/shared';
import { SelectOptions } from '../utils/select-options';
import { ParamKey } from '../models/shared/param-key';

export const productResolver: ResolveFn<
  ResolvedPagedData<Product, { quantity: number; cost: number }>
> = (route, state) => {
  const service = inject(ProductService);
  const storage = inject(StorageService);
  const selectOptions = inject(SelectOptions);

  const code = route.queryParams['code'] || route.paramMap.get('code');

  if (code) {
    return resolveByCode(service, code);
  }

  const { sort, direction } = route.queryParams;
  const activatedSort =
    sort && direction
      ? { active: sort, direction }
      : storage.getItem<Sort>('product-active-sort');

  const activeStatusOption = selectOptions.productStatus[0];

  service.setParam(
    ParamKey.Status,
    activeStatusOption.value,
    activeStatusOption
  );

  let response$;

  if (activatedSort) {
    if (
      ['quantity', 'totalCost'].includes(activatedSort.active) &&
      activatedSort.direction
    ) {
      service.setParam(ParamKey.IsCombo, false, {
        value: false,
        text: $localize`:@@product.isCombo.false:Hàng hóa`,
      });
    }

    response$ = service.fetchBySort(
      activatedSort.active,
      activatedSort.direction
    );
  } else {
    response$ = service.fetch();
  }

  return forkJoin({
    pageResult: response$,
    totalValue: service.fetchTotalValue(),
  });
};

const resolveByCode = (service: ProductService, code: string) => {
  return service.fetchBySearchText(code).pipe(
    finalize(() => service.clearParams(ParamKey.Search)),
    map((pageResult) => ({
      pageResult: pageResult,
      totalValue: {
        cost: pageResult.data[0].cost,
        quantity: pageResult.data[0].quantity,
      },
    }))
  );
};
