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
import { ValidationMessages } from '@next/d-mat-component';
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';
import { PhototakBranchService } from '../services/phototak-branch.service';
import { PhototakBranch } from '../models/company/phototak-branch';

@Component({
  selector: 'phototak-branch-form',
  imports: [
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    ReactiveFormsModule,
    ValidationMessages,
    MatIconModule,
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
          <mat-label i18n="@@photobooth.branchName">Tên chi nhánh</mat-label>
          <input matInput formControlName="branchName" />
          <mat-error
            d-validation-messages
            i18n-label="@@photobooth.branchName" label="Tên chi nhánh"
          ></mat-error>
        </mat-form-field>

        <mat-form-field>
          <mat-label i18n="@@photobooth.branchCode">Mã chi nhánh</mat-label>
          <input matInput formControlName="branchCode" />
          <mat-error
            d-validation-messages
            i18n-label="@@photobooth.branchCode" label="Mã chi nhánh"
          ></mat-error>
        </mat-form-field>

        <mat-form-field>
          <mat-label i18n="@@photobooth.manager">Quản lý</mat-label>
          <input matInput formControlName="managerName" />
          <mat-error
            d-validation-messages
            i18n-label="@@photobooth.manager" label="Quản lý"
          ></mat-error>
        </mat-form-field>

        <mat-form-field>
          <mat-label i18n="@@photobooth.address">Địa chỉ</mat-label>
          <input matInput formControlName="address" />
          <mat-error
            d-validation-messages
            i18n-label="@@photobooth.address" label="Địa chỉ"
          ></mat-error>
        </mat-form-field>

        <mat-form-field>
          <mat-label i18n="@@photobooth.phoneNumber">Số điện thoại</mat-label>
          <input matInput formControlName="phoneNumber" />
          <mat-error
            d-validation-messages
            i18n-label="@@photobooth.phoneNumber" label="Số điện thoại"
          ></mat-error>
        </mat-form-field>
      </form>
    </mat-dialog-content>

    <mat-dialog-actions>
      <button i18n="@@photobooth.close" mat-button mat-dialog-close>Đóng</button>

      <button
        mat-button
        cdkFocusInitial
        class="success"
        (click)="submit()"
      >
        <mat-icon>save</mat-icon>
        <span i18n="@@photobooth.save">Lưu</span>
      </button>
    </mat-dialog-actions>
  `,
})
export class PhototakBranchFormDialog {
  private _service = inject(PhototakBranchService);
  private _matDialogRef = inject(MatDialogRef<PhototakBranchFormDialog>);

  readonly sourceValue: PhototakBranch | null;

  get isEditing() {
    return !!this.sourceValue;
  }

  get title() {
    return this.isEditing ? $localize`:@@photobooth.editBranch:Chỉnh sửa chi nhánh` : $localize`:@@photobooth.addBranch:Thêm chi nhánh`;
  }

  formGroup = new FormGroup({
    branchName: new FormControl('', {
      validators: [Validators.required, Validators.maxLength(250)],
      nonNullable: true,
    }),
    branchCode: new FormControl('', {
      validators: [Validators.required],
      nonNullable: true,
    }),
    managerName: new FormControl('', {
      validators: [Validators.required],
      nonNullable: true,
    }),
    address: new FormControl('', {
      validators: [Validators.required],
      nonNullable: true,
    }),
    phoneNumber: new FormControl('', {
      validators: [Validators.required],
      nonNullable: true,
    }),
  });

  constructor() {
    const source = inject(MAT_DIALOG_DATA) as PhototakBranch | undefined;

    this.sourceValue = source || null;

    if (source) this.setFormValue(source);
  }

  submit(): void {
    if (this.formGroup.invalid) return this.formGroup.markAllAsTouched();

    const requestBody = this.formGroup.getRawValue();

    const response$ = this.isEditing
      ? this._service.updateBranch(this.sourceValue!.infor.id, requestBody)
      : this._service.createBranch(requestBody);

    response$.subscribe((response) => this._matDialogRef.close(response));
  }

  private setFormValue(source: PhototakBranch): void {
    this.formGroup.setValue({
      branchName: source.infor.branchName,
      branchCode: source.branchCode,
      managerName: source.managerName,
      address: source.address,
      phoneNumber: source.phoneNumber,
    });
  }
}