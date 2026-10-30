import { ResolveFn } from '@angular/router';
import { Account, GroupRole } from '../models/account/account';
import { AccountService } from '../services/account.service';
import { inject } from '@angular/core';
import { PageResult } from '@next.client/shared';

export const accountListResolver: ResolveFn<PageResult<Account>> = (
  route,
  state
) => {
  const accountService = inject(AccountService);

  return accountService.fetch();
};

export const rolesListResolver: ResolveFn<GroupRole[]> = (route, state) => {
  const accountService = inject(AccountService);

  return accountService.fetchGroups();
};
