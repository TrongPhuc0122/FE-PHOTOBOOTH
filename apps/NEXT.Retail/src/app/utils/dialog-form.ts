import {
  MatDialog,
  MatDialogConfig,
  MatDialogRef,
} from '@angular/material/dialog';
import { ComponentType } from '@angular/cdk/overlay';
import { HttpContext } from '@angular/common/http';
import { Observable, of, switchMap } from 'rxjs';
import { SKIP_LOADING } from '@next/d-mat-component';
import { Account, GroupRole } from '../models/account/account';
import { CompanyAddress } from '../models/company/company-address';
import { Branch } from '../models/company/branch';
import { AccountForm } from '../components/account-form';
import { AddressForm } from '../components/address-form';
import { BranchForm } from '../components/branch-form';
import { RoleForm } from '../components/role-form';
import { UserForm } from '../components/user-form';
import { AuthService } from '../services/auth.service';

const DIALOG_POSITION = { top: '60px' };

export class DialogForm {
  static openAccountForm(
    this: MatDialog,
    data?: Account
  ): MatDialogRef<AccountForm, Account | undefined> {
    return DialogForm.openForm(this, AccountForm, data, { width: '448px' });
  }

  static openAddressForm(
    this: MatDialog,
    data?: CompanyAddress
  ): MatDialogRef<AddressForm, CompanyAddress | undefined> {
    return DialogForm.openForm(this, AddressForm, data);
  }

  static openBranchForm(
    this: MatDialog,
    data?: Branch
  ): MatDialogRef<BranchForm, Branch | undefined> {
    return DialogForm.openForm(this, BranchForm, data);
  }

  static openRoleForm(
    this: MatDialog,
    data?: GroupRole,
    expandPanel: 'account' | 'role' | null = null
  ): MatDialogRef<RoleForm, GroupRole | undefined> {
    return this.open<RoleForm, any, GroupRole | undefined>(RoleForm, {
      position: DIALOG_POSITION,
      panelClass: ['md:!max-w-screen-md', 'sm:!max-w-screen-sm'],
      width: '768px',
      data: { source: data, expandPanel },
    });
  }

  static openUserForm(this: {
    matDialog: MatDialog;
    authService: AuthService;
  }): Observable<MatDialogRef<UserForm, undefined>> {
    return this.authService
      .getUser(new HttpContext().set(SKIP_LOADING, true))
      .pipe(
        switchMap((user) =>
          of(
            DialogForm.openForm<UserForm, any, undefined>(
              this.matDialog,
              UserForm,
              user,
              {
                panelClass: ['sm:!max-w-screen-sm'],
                width: '448px',
              }
            )
          )
        )
      );
  }

  private static openForm<TComponent, TData, TResult>(
    dialog: MatDialog,
    component: ComponentType<TComponent>,
    data?: TData,
    config?: MatDialogConfig
  ) {
    return dialog.open<TComponent, any, TResult>(component, {
      position: DIALOG_POSITION,
      ...config,
      data,
    });
  }
}
