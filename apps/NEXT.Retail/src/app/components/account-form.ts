import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import {
  SelectSearchComponent,
  SKIP_LOADING,
  ValidationMessages,
} from '@next/d-mat-component';
import { confirmationPasswordValidator } from '../utils/validators';
import { AccountService } from '../services/account.service';
import { HttpContext } from '@angular/common/http';
import { SelectionModel } from '@angular/cdk/collections';
import { Role } from '../models/account/account';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatChipsModule } from '@angular/material/chips';
import { SelectOptions } from '../utils/select-options';
import { ENABLE_ALERT, IOption } from '@next.client/shared';
import { Branch } from '../models/company/branch';
import { DNotification, DNotificationType } from '@next.client/d-mat-kit';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Component({
  selector: 'account-form',
  imports: [
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    ReactiveFormsModule,
    ValidationMessages,
    MatIconModule,
    SelectSearchComponent,
    MatButtonModule,
    MatChipsModule,
  ],
  template: `
    <h2
      mat-dialog-title
      class="!text-xl !font-medium !text-[var(--mat-sys-primary)]"
      i18n="@@account.button.add"
    >
      Tạo tài khoản
    </h2>

    <mat-dialog-content>
      <form
        class="flex flex-col gap-2"
        autocomplete="off"
        [formGroup]="formGroup"
      >
        <mat-form-field>
          <mat-label i18n="@@account.label.fullName">Tên hiển thị</mat-label>
          <input formControlName="fullName" matInput />
          <mat-error
            d-validation-messages
            i18n-label="@@account.label.fullName"
            label="Tên hiển thị"
          ></mat-error>
        </mat-form-field>

        <mat-form-field>
          <mat-label i18n="@@account.label.username">Tên tài khoản</mat-label>
          <input formControlName="username" matInput />
          <mat-error
            d-validation-messages
            i18n-label="@@account.label.username"
            label="Tên tài khoản"
          ></mat-error>
        </mat-form-field>

        <mat-form-field>
          <mat-label>Email</mat-label>
          <input formControlName="email" matInput />
          <mat-error d-validation-messages label="Email"></mat-error>
        </mat-form-field>

        <mat-form-field>
          <mat-label i18n="@@shared.label.password">Mật khẩu</mat-label>
          <input
            formControlName="password"
            matInput
            [type]="pwVisible() ? 'text' : 'password'"
          />
          <button
            aria-describedby="Toggle password visible"
            class="me-2 transition opacity-0"
            [class.opacity-100]="passwordControl.value"
            mat-icon-button
            matSuffix
            (click)="pwVisible.set(!pwVisible())"
            type="button"
          >
            <mat-icon>
              {{ pwVisible() ? 'visibility' : 'visibility_off' }}
            </mat-icon>
          </button>
          <mat-error
            d-validation-messages
            i18n-label="@@shared.label.password"
            label="Mật khẩu"
          ></mat-error>
        </mat-form-field>

        <mat-form-field>
          <mat-label i18n="@@shared.label.confirmationPassword"
            >Mật khẩu xác nhận</mat-label
          >
          <input
            formControlName="confirmationPassword"
            matInput
            [type]="confirmPwVisible() ? 'text' : 'password'"
          />
          <button
            aria-describedby="Toggle password visible"
            class="me-2 transition opacity-0"
            [class.opacity-100]="confirmationPasswordControl.value"
            mat-icon-button
            matSuffix
            (click)="confirmPwVisible.set(!confirmPwVisible())"
            type="button"
          >
            <mat-icon>
              {{ confirmPwVisible() ? 'visibility' : 'visibility_off' }}
            </mat-icon>
          </button>
          <mat-error
            d-validation-messages
            i18n-label="@@shared.label.confirmationPassword"
            label="Mật khẩu xác nhận"
          ></mat-error>
        </mat-form-field>

        <mat-form-field>
          <mat-label i18n="@@shared.label.roles">Vai trò</mat-label>
          <d-select-search
            #rolesSelectSearch
            [options]="rolesOptions()"
            filterKey="text"
            validatorKey="value"
            (selectionChange)="
              rolesSelection.select($event!.ref); rolesSelectSearch.value = null
            "
            class="w-full"
          ></d-select-search>

          <mat-chip-set aria-label="Branch selection">
            @for (role of rolesSelection.selected; track role.id) {
            <mat-chip
              class="!h-7 !ms-0 !me-1"
              [removable]="true"
              (removed)="rolesSelection.deselect(role)"
            >
              {{ role.name }}
              <button matChipRemove [attr.aria-label]="'Remove ' + role.name">
                <mat-icon>cancel</mat-icon>
              </button>
            </mat-chip>
            }
          </mat-chip-set>
        </mat-form-field>

        <mat-form-field>
          <mat-label i18n="@@account.label.branches"
            >Chi nhánh truy cập</mat-label
          >
          <d-select-search
            #branchesSelectSearch
            [formControl]="branchOptionControl"
            [options]="selectOptions.branch"
            filterKey="text"
            validatorKey="value"
            (selectionChange)="
              branchesSelection.select($event!.ref);
              branchesSelectSearch.value = null
            "
            class="w-full"
          ></d-select-search>

          <mat-chip-set aria-label="Branch selection">
            @for (branch of branchesSelection.selected; track branch.id) {
            <mat-chip
              class="!h-7 !ms-0 !me-1"
              [removable]="true"
              (removed)="branchesSelection.deselect(branch)"
            >
              {{ branch.name }}
              <button matChipRemove [attr.aria-label]="'Remove ' + branch.name">
                <mat-icon>cancel</mat-icon>
              </button>
            </mat-chip>
            }
          </mat-chip-set>

          <mat-error
            d-validation-messages
            i18n-label="@@account.label.branches"
            label="Chi nhánh truy cập"
          ></mat-error>
        </mat-form-field>
      </form>
    </mat-dialog-content>

    <mat-dialog-actions>
      <!--prettier-ignore-->
      <button mat-button mat-dialog-close i18n="@@shared.label.close">Đóng</button>

      <button
        mat-button
        cdkFocusInitial
        aria-describedby="Submit button"
        (click)="submit()"
        class="success"
      >
        <mat-icon>save</mat-icon>
        <span i18n="@@button.submit">Lưu</span>
      </button>
    </mat-dialog-actions>
  `,
})
export class AccountForm {
  private _matDialogRef = inject(MatDialogRef);
  private _service = inject(AccountService);
  private _notification = inject(DNotification);
  readonly selectOptions = inject(SelectOptions);

  rolesSelection = new SelectionModel<Role>(
    true,
    [],
    true,
    (a, b) => a.id === b.id
  );

  branchesSelection = new SelectionModel<Branch>(
    true,
    [],
    true,
    (a, b) => a.id === b.id
  );

  //#region Form Controls
  passwordControl = new FormControl('', {
    validators: [
      Validators.required,
      Validators.minLength(8),
      Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[$@$!%*?&])/),
    ],
    nonNullable: true,
  });
  confirmationPasswordControl = new FormControl('', {
    validators: [
      Validators.required,
      confirmationPasswordValidator(this.passwordControl),
    ],
    nonNullable: true,
  });
  branchOptionControl = new FormControl<IOption | null>(
    null,
    (control: AbstractControl): { [key: string]: any } | null => {
      const array = this.branchesSelection.selected;

      return array.length ? null : { emptyArray: true };
    }
  );

  formGroup = new FormGroup({
    fullName: new FormControl('', {
      validators: [Validators.required, Validators.maxLength(50)],
      nonNullable: true,
    }),
    username: new FormControl('', {
      validators: [Validators.required],
      nonNullable: true,
    }),
    email: new FormControl('', {
      validators: [Validators.email, Validators.maxLength(50)],
      nonNullable: true,
    }),
    password: this.passwordControl,
    confirmationPassword: this.confirmationPasswordControl,
  });
  //#endregion

  pwVisible = signal(false);

  confirmPwVisible = signal(false);

  rolesOptions = signal<IOption[]>([]);

  constructor() {
    this.configureReactiveForm();

    this.fetchRoleOptions();
  }

  submit(): void {
    this.formGroup.updateValueAndValidity();

    const isRolesSelected = this.rolesSelection.hasValue();

    if (this.formGroup.invalid || !isRolesSelected) {
      this.formGroup.markAllAsTouched();

      if (!isRolesSelected) {
        this._notification.toast({
          type: DNotificationType.Error,
          message: $localize`:@@account.message.roles:Cần chọn ít nhất một vai trò cho tài khoản`,
        });
      }

      return;
    }

    this._service
      .create(
        {
          ...this.formGroup.getRawValue(),
          branchIds: this.branchesSelection.selected.map((branch) => branch.id),
          groupIds: this.rolesSelection.selected.map((group) => group.id),
        },
        new HttpContext().set(ENABLE_ALERT, true)
      )
      .subscribe((response) => this._matDialogRef.close(response));
  }

  private configureReactiveForm(): void {
    this.passwordControl.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() =>
        this.confirmationPasswordControl.updateValueAndValidity()
      );
  }

  private fetchRoleOptions(): void {
    this._service
      .fetchGroups(new HttpContext().set(SKIP_LOADING, true))
      .subscribe((response) => {
        this.rolesOptions.set(
          response.map((group) => ({
            text: group.name,
            value: group.id,
            ref: group,
          }))
        );
      });
  }
}
