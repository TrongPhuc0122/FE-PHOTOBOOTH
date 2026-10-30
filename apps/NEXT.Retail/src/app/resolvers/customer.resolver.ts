import { inject } from '@angular/core';
import { Sort } from '@angular/material/sort';
import { ResolveFn } from '@angular/router';
import { ResolvedPagedData, StorageService } from '@next.client/shared';
import { finalize, forkJoin, map } from 'rxjs';
import { Customer } from '../models/partner/customer';
import { ParamKey } from '../models/shared/param-key';
import { CustomerService } from '../services/customer.service';
import { SelectOptions } from '../utils/select-options';
import { CUSTOMER_SORT_KEY } from '../utils/constants';

export const customerResolver: ResolveFn<
  ResolvedPagedData<Customer, { debt: number; revenue: number }>
> = (route, state) => {
  const service = inject(CustomerService);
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
      : storage.getItem<Sort>(CUSTOMER_SORT_KEY);

  const activeStatusOption = selectOptions.customerStatus[0];

  service.setParam(
    ParamKey.Status,
    activeStatusOption.value,
    activeStatusOption
  );

  let pageResult$;

  if (activatedSort) {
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

const resolveByCode = (service: CustomerService, code: string) => {
  return service.fetchBySearchText(code).pipe(
    finalize(() => service.clearParams(ParamKey.Search)),
    map((pageResult) => ({
      pageResult: pageResult,
      totalValue: {
        revenue: pageResult.data[0].revenue!,
        debt: pageResult.data[0].debt!,
      },
    }))
  );
};
