import { inject, Injectable } from '@angular/core';
import { HttpContext } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { SKIP_LOADING } from '@next/d-mat-component';
import { IOption } from '@next.client/shared';
import { CompanyService } from '../services/company.service';

@Injectable({
  providedIn: 'root',
})
export class SelectOptions {
  private readonly _companyService = inject(CompanyService);

  branch = (
    startWith: string | null,
    pageIndex: number
  ): Observable<IOption[]> =>
    this._companyService.fetchBranches(startWith, pageIndex).pipe(
      map((pageResult) => pageResult.data),
      this.mapItemsToOptions()
    );

  address = (
    startWith: string | null,
    pageIndex: number
  ): Observable<IOption[]> =>
    this._companyService
      .fetchAddresses(
        startWith,
        pageIndex,
        new HttpContext().set(SKIP_LOADING, true)
      )
      .pipe(
        map((pageResult) => pageResult.data),
        this.mapItemsToOptions()
      );

  //#region Private methods
  private mapItemsToOptions<T extends Record<string, any>>(
    textKey: string = 'name',
    valueKey: string = 'id'
  ): (response$: Observable<T[]>) => Observable<IOption<T>[]> {
    return (response$: Observable<T[]>) =>
      response$.pipe(
        map((items: T[]) =>
          items.map(
            (i) =>
              ({ text: i[textKey], value: i[valueKey], ref: i } as IOption<T>)
          )
        )
      );
  }
  //#endregion
}
