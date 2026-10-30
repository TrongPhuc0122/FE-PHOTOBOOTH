import { ResolveFn } from '@angular/router';
import { Observable } from 'rxjs';
import { PriceType, ProductPrice } from '../models/product/product-price';
import { ProductPriceService } from '../services/product-price.service';
import { inject } from '@angular/core';
import { PageResult } from '@next.client/shared';

export const productPriceResolver: ResolveFn<
  Observable<PageResult<ProductPrice>>
> = (route, state) => {
  const service = inject(ProductPriceService);

  return service.fetch();
};

export const priceTypeResolver: ResolveFn<Observable<PageResult<PriceType>>> = (
  route,
  state
) => {
  const service = inject(ProductPriceService);

  return service.fetchPriceTypes(null, 0);
};
