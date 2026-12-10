import {
  MatDialog,
  MatDialogConfig,
  MatDialogRef,
} from '@angular/material/dialog';
import { ComponentType } from '@angular/cdk/overlay';
import { HttpContext } from '@angular/common/http';
import { Observable, of, switchMap } from 'rxjs';
import { SKIP_LOADING } from '@next/d-mat-component';
import { UserForm } from '../components/user-form';
import { AuthService } from '../services/auth.service';

const DIALOG_POSITION = { top: '60px' };

export class DialogForm {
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
