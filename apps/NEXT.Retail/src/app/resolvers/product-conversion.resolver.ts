import { ResolveFn } from '@angular/router';
import { ProductConversionService } from '../services/product-conversion.service';
import { inject } from '@angular/core';
import { ProductConversion } from '../models/product/product-conversion';
import { PageResult } from '@next.client/shared';
import {
  getNormalizedDateRangeParam,
  timeRangeOptions,
} from '../utils/common-utils';
import { finalize } from 'rxjs';
import { ParamKey } from '../models/shared/param-key';

export const productConversionResolver: ResolveFn<
  PageResult<ProductConversion>
> = (route, state) => {
  const service = inject(ProductConversionService);

  const code = route.queryParams['code'] || route.paramMap.get('code');

  if (code)
    return service
      .fetchBySearchText(code)
      .pipe(finalize(() => service.clearParams(ParamKey.Search)));

  service.patchParams(
    getNormalizedDateRangeParam(timeRangeOptions()[3].value)!
  );

  return service.fetch();
};
