import { Component, inject } from '@angular/core';
import { ReceiptService } from '../services/receipt.service';
import { ReceiptType } from '../models/transaction/receipt';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { ValidationMessages } from '@next/d-mat-component';
import { HttpContext } from '@angular/common/http';
import { ENABLE_ALERT } from '@next.client/shared';
import { DNotification, DNotificationType } from '@next.client/d-mat-kit';
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';

@Component({
  selector: 'receipt-type-form',
  imports: [
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    ReactiveFormsModule,
    ValidationMessages,
    MatIconModule,
    MatCheckboxModule,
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
        class="!mt-2 flex flex-col gap-2 *:w-full"
        autocomplete="off"
        [formGroup]="formGroup"
      >
        <mat-form-field>
          <input
            matInput
            formControlName="name"
            i18n-placeholder="@@receipt.label.type"
            placeholder="Loại thu"
          />
          <mat-error
            d-validation-messages
            i18n-label="@@receipt.label.type"
            label="Loại thu"
          ></mat-error>
        </mat-form-field>

        <mat-checkbox
          formControlName="isAccounted"
          class="mb-1"
          i18n="@@receipt.label.isAccounted"
          >Hạch toán vào kết quả kinh doanh</mat-checkbox
        >
      </form>
    </mat-dialog-content>

    <mat-dialog-actions>
      <!--prettier-ignore-->
      <button mat-button mat-dialog-close i18n="@@shared.label.close">Đóng</button>

      @if (isEditing && !sourceValue?.isSystem) {
      <button
        mat-button
        class="error"
        (click)="remove()"
        aria-describedby="Delete receipt type button"
      >
        <mat-icon>delete</mat-icon><span i18n="@@button.remove">Xóa</span>
      </button>
      }

      <button
        mat-button
        cdkFocusInitial
        class="success"
        (click)="submit()"
        aria-describedby="Save changes to receipt type button"
      >
        <mat-icon>save</mat-icon>
        <span i18n="@@button.submit">Lưu</span>
      </button>
    </mat-dialog-actions>
  `,
})
export class ReceiptTypeForm {
  private _service = inject(ReceiptService);
  private _matDialogRef = inject(MatDialogRef);
  private _notification = inject(DNotification);

  readonly sourceValue: ReceiptType | null;

  get isEditing() {
    return !!this.sourceValue;
  }

  get title() {
    return this.isEditing
      ? $localize`:@@receipt.title.update:Chỉnh sửa loại thu`
      : $localize`:@@receipt.title.create:Thêm loại thu`;
  }

  formGroup = new FormBuilder().nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(250)]],
    isAccounted: [true, [Validators.required]],
  });

  constructor() {
    const source = inject(MAT_DIALOG_DATA) as ReceiptType | undefined;

    this.sourceValue = source || null;

    if (source)
      this.formGroup.setValue({
        name: source.name,
        isAccounted: source.isAccounted,
      });
  }

  submit(): void {
    if (this.formGroup.invalid) return this.formGroup.markAllAsTouched();

    const formValue = this.formGroup.getRawValue();

    const context = new HttpContext().set(ENABLE_ALERT, true);

    const response$ = this.isEditing
      ? this._service.updateType(this.sourceValue!.id, formValue, context)
      : this._service.createType(formValue, context);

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
            .deleteType(source.id, new HttpContext().set(ENABLE_ALERT, true))
            .subscribe(() => this._matDialogRef.close()),
      },
    });
  }
}
