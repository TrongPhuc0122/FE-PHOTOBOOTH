import { ResolveFn } from '@angular/router';
import { ProductPlatform } from '../models/online-sales/product-platform';
import { inject } from '@angular/core';
import { ProductPlatformService } from '../services/product-platform.service';
import { PageResult } from '@next.client/shared';
import { ParamKey } from '../models/shared/param-key';

export const platformProductResolver: ResolveFn<PageResult<ProductPlatform>> = (
  route,
  state
) => {
  const service = inject(ProductPlatformService);

  service.setParam(ParamKey.SearchOnPlatform, true);

  return service.fetch();
};
