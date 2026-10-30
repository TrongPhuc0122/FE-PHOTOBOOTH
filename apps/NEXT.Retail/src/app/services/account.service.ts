import { Injectable } from '@angular/core';
import { Account, GroupRole, Role } from '../models/account/account';
import { environment } from '../../environments/environment.development';
import { HttpContext } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { PagingService_v2 } from '@next.client/shared';
import { ParamKey } from '../models/shared/param-key';

@Injectable({
  providedIn: 'root',
})
export class AccountService extends PagingService_v2<Account, ParamKey> {
  constructor() {
    super(`${environment.apiUrl}/api/Account/GetAccounts`);
  }

  create(
    body: {
      username: string;
      fullName: string;
      email: string;
      password: string;
      groupIds: string[];
      branchIds: number[];
    },
    context?: HttpContext
  ): Observable<Account> {
    const _body = {
      userName: body.username,
      fullName: body.fullName,
      email: body.email,
      password: body.password,
      groups: body.groupIds,
      branchIds: body.branchIds,
    };

    return this.http.post<Account>(
      `${environment.apiUrl}/api/Account/AddAccount`,
      _body,
      { context }
    );
  }

  delete(id: string, context?: HttpContext): Observable<unknown> {
    return this.http.delete<unknown>(
      `${environment.apiUrl}/api/Account/DeleteAccount`,
      { params: { id }, context }
    );
  }

  updateAccessibleBranches(
    id: string,
    body: {
      branchIds: number[];
    },
    context?: HttpContext
  ): Observable<unknown> {
    return this.http.put<unknown>(
      `${environment.apiUrl}/api/Account/UpdateBranches`,
      { userId: id, ...body },
      { context }
    );
  }

  //#region Group & Roles
  fetchGroups(context?: HttpContext): Observable<GroupRole[]> {
    return this.http.get<GroupRole[]>(
      `${environment.apiUrl}/api/Account/GetGroups`,
      { context }
    );
  }

  fetchRoles(context?: HttpContext): Observable<Role[]> {
    return this.http.get<Role[]>(`${environment.apiUrl}/api/Account/GetRoles`, {
      context,
    });
  }

  fetchGroupById(
    id: string,
    args: Record<string, string | boolean | number> = {},
    context?: HttpContext
  ): Observable<{
    applicationGroup: GroupRole;
    roles: Role[];
    userIds?: string[];
  }> {
    return this.http
      .get<any>(`${environment.apiUrl}/api/Account/GetGroup`, {
        params: { groupId: id, ...args },
        context,
      })
      .pipe(
        map(({ applicationGroup, roles, users }) => ({
          applicationGroup,
          roles,
          userIds: users,
        }))
      );
  }

  updateGroup(
    id: string,
    body: {
      name: string;
      description: string | null;
      roleIds: string[];
      userIds?: string[];
    },
    context?: HttpContext
  ): Observable<unknown> {
    return this.http.put<unknown>(
      `${environment.apiUrl}/api/Account/UpdateGroup`,
      { ...body, id },
      { context }
    );
  }

  createGroup(
    body: {
      name: string;
      description: string | null;
      roleIds: string[];
      userIds?: string[];
    },
    context?: HttpContext
  ): Observable<{
    applicationGroup: GroupRole;
    roles: Role[];
    users?: string[];
  }> {
    return this.http.post<{
      applicationGroup: GroupRole;
      roles: Role[];
      users?: string[];
    }>(`${environment.apiUrl}/api/Account/AddGroup`, body, { context });
  }

  deleteGroup(id: string, context?: HttpContext): Observable<unknown> {
    return this.http.get<unknown>(
      `${environment.apiUrl}/api/Account/DeleteGroup`,
      { params: { id }, context }
    );
  }
  //#endregion
}
