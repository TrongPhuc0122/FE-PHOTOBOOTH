import { ResolveFn } from '@angular/router';
import { Supplier } from '../models/partner/supplier';
import { inject } from '@angular/core';
import { finalize, forkJoin, map } from 'rxjs';
import { SupplierService } from '../services/supplier.service';
import { ResolvedPagedData, StorageService } from '@next.client/shared';
import { Sort } from '@angular/material/sort';
import { SelectOptions } from '../utils/select-options';
import { ParamKey } from '../models/shared/param-key';
import { SUPPLIER_SORT_KEY } from '../utils/constants';

export const supplierResolver: ResolveFn<
  ResolvedPagedData<Supplier, { debt: number; purchase: number }>
> = (route, state) => {
  const service = inject(SupplierService);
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
      : storage.getItem<Sort>(SUPPLIER_SORT_KEY);

  const activeStatusOption = selectOptions.supplierStatus[0];

  service.setParam(
    ParamKey.Status,
    activeStatusOption.value,
    activeStatusOption
  );

  let response$;

  if (activatedSort) {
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

const resolveByCode = (service: SupplierService, code: string) => {
  return service.fetchBySearchText(code).pipe(
    finalize(() => service.clearParams(ParamKey.Search)),
    map((pageResult) => ({
      pageResult: pageResult,
      totalValue: {
        purchase: pageResult.data[0].purchase!,
        debt: pageResult.data[0].debt!,
      },
    }))
  );
};
