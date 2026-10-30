import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { computed, inject, Injectable } from '@angular/core';
import {
  ParamValue,
  QueryParamService,
  SKIP_LOADING,
} from '@next/d-mat-component';
import { map, Observable } from 'rxjs';
import { SortDirection } from '@angular/material/sort';
import { PageEvent } from '@angular/material/paginator';
import { ERROR_MESSAGE } from '../tokens';
import { PageResult } from '../models/page-result';

type PagingKey = 'pageSize' | 'index' | 'orderBy' | 'orderDirection' | 'search';

// @Injectable({
//   providedIn: 'root',
// })
// export abstract class PagingService<
//   T = unknown,
//   K extends string = PagingKey
// > extends QueryParamService<K> {
//   protected readonly http = inject(HttpClient);

//   constructor(protected fetchUrl: string) {
//     super();

//     this.params();

//     this.patchParams({ pageSize: 10, index: 0 } as Record<K, number>);
//   }

//   protected get httpParams() {
//     return computed(() => {
//       const raw = this.params();

//       const normalizedParams = Object.fromEntries(
//         Object.entries(raw)
//           .filter(
//             ([_, value]) => !(typeof value === 'string' && value.trim() === '')
//           )
//           .map(([key, value]) => {
//             if (Array.isArray(value)) return [key, value.map(String)];
//             return [key, String(value)];
//           })
//       ) as Record<string, string | string[]>;

//       return new HttpParams({ fromObject: normalizedParams });
//     });
//   }

//   get customParams() {
//     return computed(() => {
//       const result = {} as Partial<Record<PagingKey | K, ParamValue>>;

//       for (const _key in this.params()) {
//         const key = _key as K;
//         if (
//           ![
//             'pageSize',
//             'index',
//             'search',
//             'orderBy',
//             'orderDirection',
//           ].includes(key as string)
//         ) {
//           result[key] = this.params()[key];
//         }
//       }

//       return result;
//     });
//   }

//   get customParamsWithRef() {
//     return computed(() => {
//       const rawParams = this.customParams();
//       const result = {} as Partial<
//         Record<K, { value: ParamValue; ref: unknown }>
//       >;

//       for (const _key in rawParams) {
//         const key = _key as K;

//         result[key] = {
//           value: rawParams[key]!,
//           ref: this.getParamRef(key),
//         };
//       }

//       return result;
//     });
//   }

//   fetch(context?: HttpContext): Observable<IApiResponse<T[]>> {
//     return this.http.get<IApiResponse<T[]>>(this.fetchUrl, {
//       params: this.httpParams(),
//       context: (context || new HttpContext()).set(
//         ERROR_MESSAGE,
//         $localize`:@@paging.message.error:Đã có lỗi xảy ra trong quá trình lấy dữ liệu. Vui lòng liên hệ quản trị viên để được hỗ trợ!`
//       ),
//     });
//   }

//   searchWithPaging(
//     startWith: string | null,
//     pageIndex: number,
//     pageSize: number = 10,
//     args: Record<string, string | boolean | number> = {}
//   ): Observable<T[]> {
//     return this.http
//       .get<IApiResponse<T[]>>(this.fetchUrl, {
//         context: new HttpContext().set(SKIP_LOADING, true),
//         params: {
//           search: startWith || '',
//           index: pageIndex,
//           pageSize: pageSize,
//           ...args,
//         },
//       })
//       .pipe(map((response: IApiResponse<T[]>) => response.response));
//   }

//   fetchByPage(
//     page: PageEvent,
//     context?: HttpContext
//   ): Observable<IApiResponse<T[]>> {
//     this.patchParams({
//       pageSize: page.pageSize,
//       index: page.pageIndex,
//     } as Partial<Record<PagingKey | K, number>>);
//     return this.fetch(context);
//   }

//   fetchBySort(
//     key: string,
//     direction: SortDirection,
//     context?: HttpContext
//   ): Observable<IApiResponse<T[]>> {
//     if (direction) {
//       this.patchParams({
//         orderBy: key,
//         orderDirection: direction,
//       } as Partial<Record<PagingKey | K, number>>);
//     } else this.clearParams(['orderBy', 'orderDirection'] as K[]);

//     return this.fetch(context);
//   }

//   fetchBySearchText(
//     startWith: string,
//     context?: HttpContext
//   ): Observable<IApiResponse<T[]>> {
//     if (startWith) {
//       this.setParam('search' as K, startWith);
//       this.setParam('index' as K, 0);
//     } else this.clearParams('search' as K);

//     return this.fetch(context);
//   }

//   resetParams(preservedKeys: string[] = []): void {
//     const currentParams = this.params();
//     const defaultParams = {
//       pageSize: 10,
//       index: 0,
//     } as Partial<Record<K, number>>;

//     const retainedParams = preservedKeys.reduce((acc, key) => {
//       if (key in currentParams)
//         acc.push({
//           key: key as K,
//           value: currentParams[key as K] as ParamValue,
//           ref: this.getParamRef(key as K)
//         });
//       return acc;
//     }, [] as { key: K; value: ParamValue; ref: unknown }[]);

//     this.setParams(defaultParams);
//     retainedParams.forEach(p => this.setParam(p.key, p.value, p.ref));
//   }
// }

@Injectable({
  providedIn: 'root',
})
export abstract class PagingService_v2<
  T,
  K extends string
> extends QueryParamService<K> {
  protected readonly http = inject(HttpClient);

  protected get httpParams() {
    return computed(() => {
      const raw = this.params();

      const normalizedParams = Object.fromEntries(
        Object.entries(raw)
          .filter(
            ([_, value]) => !(typeof value === 'string' && value.trim() === '')
          )
          .map(([key, value]) => {
            if (Array.isArray(value)) return [key, value.map(String)];
            return [key, String(value)];
          })
      ) as Record<string, string | string[]>;

      return new HttpParams({ fromObject: normalizedParams });
    });
  }

  get customParams() {
    return computed(() => {
      const result = {} as Partial<Record<K, ParamValue>>;

      for (const key in this.params()) {
        if (
          !['pageSize', 'index', 'search', 'sortBy', 'sortDirection'].includes(
            key
          )
        ) {
          result[key] = this.params()[key];
        }
      }

      return result;
    });
  }

  get customParamsWithRef() {
    return computed(() => {
      const rawParams = this.customParams();
      const result = {} as Partial<
        Record<K, { value: ParamValue; ref: unknown }>
      >;

      for (const key in rawParams) {
        result[key] = {
          value: rawParams[key]!,
          ref: this.getParamRef(key),
        };
      }

      return result;
    });
  }

  constructor(protected fetchUrl: string) {
    super();

    this.params();

    this.patchParams({
      pageSize: 10,
      index: 0,
    } as Record<K, number>);
  }

  fetch(context?: HttpContext): Observable<PageResult<T>> {
    return this.http.get<PageResult<T>>(this.fetchUrl, {
      params: this.httpParams(),
      context: (context || new HttpContext()).set(
        ERROR_MESSAGE,
        $localize`:@@paging.message.error:Đã có lỗi xảy ra trong quá trình lấy dữ liệu. Vui lòng liên hệ quản trị viên để được hỗ trợ!`
      ),
    });
  }

  searchWithPaging(
    startWith: string | null,
    pageIndex: number,
    pageSize: number = 10,
    args: Record<string, string | boolean | number> = {}
  ): Observable<T[]> {
    return this.http
      .get<PageResult<T>>(this.fetchUrl, {
        context: new HttpContext().set(SKIP_LOADING, true),
        params: {
          search: startWith || '',
          index: pageIndex,
          pageSize: pageSize,
          ...args,
        },
      })
      .pipe(map((pageResult: PageResult<T>) => pageResult.data));
  }

  fetchByPage(
    page: PageEvent,
    context?: HttpContext
  ): Observable<PageResult<T>> {
    this.patchParams({
      pageSize: page.pageSize,
      index: page.pageIndex,
    } as Partial<Record<K, number>>);

    return this.fetch(context);
  }

  fetchBySort(
    key: string,
    direction: SortDirection,
    context?: HttpContext
  ): Observable<PageResult<T>> {
    if (direction) {
      this.patchParams({
        sortBy: key,
        sortDirection: direction,
      } as Partial<Record<K, number>>);
    } else this.clearParams(['sortBy', 'sortDirection'] as K[]);

    return this.fetch(context);
  }

  fetchBySearchText(
    startWith: string,
    context?: HttpContext
  ): Observable<PageResult<T>> {
    if (startWith) {
      this.patchParams({ search: startWith, index: 0 } as Record<
        K,
        ParamValue
      >);
    } else this.clearParams('search' as K);

    return this.fetch(context);
  }

  resetParams(preservedKeys: (keyof K)[] = []): void {
    const currentParams = this.params();
    const defaultParams = {
      pageSize: 10,
      index: 0,
    } as Partial<Record<K, number>>;

    const retainedParams = preservedKeys.reduce((acc, key) => {
      if (key in currentParams)
        acc.push({
          key: key as K,
          value: currentParams[key as K] as ParamValue,
          ref: this.getParamRef(key as K),
        });
      return acc;
    }, [] as { key: K; value: ParamValue; ref: unknown }[]);

    this.setParams(defaultParams);
    retainedParams.forEach((p) => this.setParam(p.key, p.value, p.ref));
  }
}
