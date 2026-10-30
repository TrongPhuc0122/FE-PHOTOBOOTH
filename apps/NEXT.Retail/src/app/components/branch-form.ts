import { Component, inject } from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { CompanyService } from '../services/company.service';
import { Branch } from '../models/company/branch';
import {
  OptionDirective,
  SelectSearchComponent,
  ValidationMessages,
} from '@next/d-mat-component';
import { SelectOptions } from '../utils/select-options';
import { AuthorizeDirective, ENABLE_ALERT, IOption } from '@next.client/shared';
import { HttpContext } from '@angular/common/http';
import { DNotification, DNotificationType } from '@next.client/d-mat-kit';
import { DialogForm } from '../utils/dialog-form';
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';

@Component({
  selector: 'branch-form',
  imports: [
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    ReactiveFormsModule,
    ValidationMessages,
    MatIconModule,
    SelectSearchComponent,
    OptionDirective,
    AuthorizeDirective,
  ],
  template: `
    <h2
      mat-dialog-title
      class="!text-xl !font-medium !text-[var(--mat-sys-primary)]"
    >
      {{ title }}
    </h2>

    <mat-dialog-content>
      <form
        class="flex flex-col gap-2"
        autocomplete="off"
        [formGroup]="formGroup"
      >
        <mat-form-field>
          <mat-label i18n="@@branch.label.name">Tên chi nhánh</mat-label>
          <input matInput formControlName="name" />
          <mat-error
            d-validation-messages
            i18n-label="@@branch.label.name"
            label="Tên chi nhánh"
          ></mat-error>
        </mat-form-field>

        <mat-form-field>
          <mat-label i18n="@@shared.label.address">Địa chỉ</mat-label>
          <d-select-search
            [options]="selectOptions.address"
            filterKey="text"
            validatorKey="value"
            formControlName="addressOption"
          >
            <ng-container *dOption="let option">
              <div class="text-base/6 my-2">
                <p class="font-medium">{{ option.text }}</p>
                <div class="mr-7">
                  <p>{{ option.ref?.phoneNumber }}</p>
                  <p>{{ option.ref?.address }}</p>
                </div>
              </div>

              <button
                authBy="SettingCompany"
                type="button"
                mat-icon-button
                aria-describedby="Edit button"
                class="!absolute right-0 top-[50%] -translate-y-[50%] transition me-2 scale-[0.7] hover:scale-75"
                (click)="$event.stopPropagation(); openAddressForm(option.ref)"
              >
                <mat-icon>edit</mat-icon>
              </button>
            </ng-container>
          </d-select-search>

          <button
            authBy="SettingCompany"
            type="button"
            matSuffix
            mat-icon-button
            aria-describedby="Add button"
            class="mr-2 scale-[0.7] hover:scale-75"
            (click)="$event.stopPropagation(); openAddressForm()"
          >
            <mat-icon>add</mat-icon>
          </button>

          <mat-error
            d-validation-messages
            i18n-label="@@shared.label.address"
            label="Địa chỉ"
          ></mat-error>
        </mat-form-field>
      </form>
    </mat-dialog-content>

    <mat-dialog-actions>
      <!--prettier-ignore-->
      <button mat-button mat-dialog-close i18n="@@shared.label.close">Đóng</button>

      @if (isEditing) {
      <button
        mat-button
        class="error"
        (click)="remove()"
        aria-describedby="Delete brand button"
      >
        <mat-icon>delete</mat-icon>
        <span i18n="@@button.delete">Xóa</span>
      </button>
      }

      <button
        mat-button
        cdkFocusInitial
        class="success"
        (click)="submit()"
        aria-describedby="Save changes to brand button"
      >
        <mat-icon>save</mat-icon>
        <span i18n="@@button.submit">Lưu</span>
      </button>
    </mat-dialog-actions>
  `,
})
export class BranchForm {
  private _service = inject(CompanyService);
  private _matDialogRef = inject(MatDialogRef);
  private _notification = inject(DNotification);
  readonly selectOptions = inject(SelectOptions);

  openAddressForm = DialogForm.openAddressForm.bind(inject(MatDialog));

  readonly sourceValue: Branch | null;

  get isEditing() {
    return !!this.sourceValue;
  }

  get title() {
    return this.isEditing
      ? $localize`:@@branch.title.update:Chỉnh sửa chi nhánh`
      : $localize`:@@branch.title.add:Thêm chi nhánh`;
  }

  formGroup = new FormGroup({
    name: new FormControl('', {
      validators: [Validators.required, Validators.maxLength(250)],
      nonNullable: true,
    }),
    addressOption: new FormControl<IOption | null>(null, Validators.required),
  });

  constructor() {
    const source = inject(MAT_DIALOG_DATA) as Branch | undefined;

    this.sourceValue = source || null;

    if (source) this.setFormValue(source);
  }

  submit(): void {
    if (this.formGroup.invalid) return this.formGroup.markAllAsTouched();

    const context = new HttpContext().set(ENABLE_ALERT, true);

    const formValue = this.formGroup.getRawValue();

    const requestBody = {
      name: formValue.name,
      addressId: formValue.addressOption?.value,
    };

    const response$ = this.isEditing
      ? this._service.updateBranch(this.sourceValue!.id, requestBody, context)
      : this._service.createBranch(requestBody, context);

    response$.subscribe((response) => this._matDialogRef.close(response));
  }

  remove(): void {
    const source = this.sourceValue;
    if (!source) return;

    this._notification.notify({
      type: DNotificationType.Warn,
      message: $localize`:@@shared.message.remove:Bạn đang xóa *${source.name}*. Hãy xác nhận bên dưới!`,
      action: {
        callback: () =>
          this._service
            .deleteBranch(source.id, new HttpContext().set(ENABLE_ALERT, true))
            .subscribe(() => this._matDialogRef.close()),
      },
    });
  }

  private setFormValue(source: Branch) {
    this.formGroup.setValue({
      name: source.name,
      addressOption: source.address
        ? {
            text: source.address.name,
            value: source.address.id,
          }
        : null,
    });
  }
}
