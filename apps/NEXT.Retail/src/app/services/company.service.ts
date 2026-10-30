import { HttpClient, HttpContext } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Branch } from '../models/company/branch';
import { CompanyAddress } from '../models/company/company-address';
import { SKIP_LOADING } from '@next/d-mat-component';
import { environment } from '../../environments/environment.development';
import { PageResult } from '@next.client/shared';
import { BankAccount } from '../models/transaction/bank-account';
import { ParamKey } from '../models/shared/param-key';

@Injectable({
  providedIn: 'root',
})
export class CompanyService {
  private readonly _http = inject(HttpClient);

  fetchById(
    id: string,
    context?: HttpContext
  ): Observable<{ id: string; name: string }> {
    return this._http.get<{ id: string; name: string }>(
      `${environment.apiUrl}/api/Company/Get`,
      { params: { id }, context }
    );
  }

  //#region Branch
  fetchBranches(
    startWith: string | null,
    pageIndex: number
  ): Observable<PageResult<Branch>> {
    return this._http.get<PageResult<Branch>>(
      `${environment.apiUrl}/api/Company/GetBranches`,
      {
        context: new HttpContext().set(SKIP_LOADING, true),
        params: {
          [ParamKey.Search]: startWith || '',
          [ParamKey.PageIndex]: pageIndex,
        },
      }
    );
  }

  createBranch(
    body: { name: string; addressId?: number },
    context?: HttpContext
  ): Observable<Branch> {
    return this._http.post<Branch>(
      `${environment.apiUrl}/api/Company/AddBranch`,
      body,
      { context }
    );
  }

  deleteBranch(id: number, context?: HttpContext): Observable<unknown> {
    return this._http.delete<unknown>(
      `${environment.apiUrl}/api/Company/DeleteBranch`,
      {
        params: { id },
        context,
      }
    );
  }

  updateBranch(
    id: number,
    body: { name: string; addressId?: number },
    context?: HttpContext
  ): Observable<Branch> {
    return this._http.put<Branch>(
      `${environment.apiUrl}/api/Company/UpdateBranch`,
      { id, ...body },
      { context }
    );
  }
  //#endregion

  //#region Address
  fetchAddresses(
    startWith: string | null,
    pageIndex: number,
    context?: HttpContext
  ): Observable<PageResult<CompanyAddress>> {
    return this._http.get<PageResult<CompanyAddress>>(
      `${environment.apiUrl}/api/Company/GetAddresses`,
      {
        context,
        params: {
          [ParamKey.Search]: startWith || '',
          [ParamKey.PageIndex]: pageIndex,
        },
      }
    );
  }

  createAddress(
    body: { name: string; address: string; phoneNumber: string },
    context?: HttpContext
  ): Observable<CompanyAddress> {
    return this._http.post<CompanyAddress>(
      `${environment.apiUrl}/api/Company/AddAddress`,
      body,
      { context }
    );
  }

  deleteAddress(id: number, context?: HttpContext): Observable<unknown> {
    return this._http.delete<unknown>(
      `${environment.apiUrl}/api/Company/DeleteAddress`,
      {
        params: { id },
        context,
      }
    );
  }

  updateAddress(
    id: number,
    body: { name: string; address: string; phoneNumber: string },
    context?: HttpContext
  ): Observable<CompanyAddress> {
    return this._http.put<CompanyAddress>(
      `${environment.apiUrl}/api/Company/UpdateAddress`,
      { id, ...body },
      { context }
    );
  }
  //#endregion

  //#region Bank Account Type
  fetchBankAccounts(
    startWith: string | null,
    pageIndex: number,
    context?: HttpContext
  ): Observable<PageResult<BankAccount>> {
    return this._http.get<PageResult<BankAccount>>(
      `${environment.apiUrl}/api/Bank/GetList`,
      {
        params: {
          [ParamKey.Search]: startWith || '',
          [ParamKey.PageIndex]: pageIndex,
        },
        context,
      }
    );
  }

  createBankAccount(
    body: { name: string; bankName: string; bankNumber: string },
    context?: HttpContext
  ): Observable<BankAccount> {
    return this._http.post<BankAccount>(
      `${environment.apiUrl}/api/Bank/Add`,
      body,
      { context }
    );
  }

  updateBankAccount(
    id: number,
    body: { name: string; bankName: string; bankNumber: string },
    context?: HttpContext
  ): Observable<BankAccount> {
    return this._http.put<BankAccount>(
      `${environment.apiUrl}/api/Bank/Update`,
      { id, ...body },
      { context }
    );
  }

  deleteBankAccount(id: number, context?: HttpContext): Observable<unknown> {
    return this._http.delete<unknown>(`${environment.apiUrl}/api/Bank/Delete`, {
      params: { id },
      context,
    });
  }
  //#endregion
}
