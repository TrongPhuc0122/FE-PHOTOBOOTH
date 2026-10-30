import {
  Component,
  inject,
} from '@angular/core';
import { ProductPriceService } from '../services/product-price.service';
import { PriceType } from '../models/product/product-price';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { ValidationMessages } from '@next/d-mat-component';
import { ENABLE_ALERT } from '@next.client/shared';
import { HttpContext } from '@angular/common/http';
import { DNotification, DNotificationType } from '@next.client/d-mat-kit';
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';

@Component({
  selector: 'price-type-form',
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
          <input
            matInput
            formControlName="name"
            i18n-placeholder="@@productPrice.label.name"
            placeholder="Tên bảng giá"
          />
          <mat-error
            d-validation-messages
            i18n-label="@@productPrice.label.name"
            label="Tên bảng giá"
          ></mat-error>
        </mat-form-field>

        <mat-form-field>
          <textarea
            matInput
            formControlName="description"
            i18n-placeholder="@@shared.label.description"
            placeholder="Mô tả"
          ></textarea>
          <mat-error
            d-validation-messages
            i18n-label="@@shared.label.description"
            label="Mô tả"
          ></mat-error>
        </mat-form-field>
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
        aria-describedby="Delete price type button"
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
        aria-describedby="Save changes to price type button"
      >
        <mat-icon>save</mat-icon>
        <span i18n="@@button.submit">Lưu</span>
      </button>
    </mat-dialog-actions>
  `,
})
export class PriceTypeForm {
  private _service = inject(ProductPriceService);
  private _matDialogRef = inject(MatDialogRef);
  private _notification = inject(DNotification);

  readonly sourceValue: PriceType | null;

  get isEditing() {
    return !!this.sourceValue;
  }

  get title() {
    return this.isEditing
      ? $localize`:@@productPrice.title.update:Chỉnh sửa bảng giá`
      : $localize`:@@productPrice.title.add:Thêm bảng giá`;
  }

  formGroup = new FormBuilder().nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(250)]],
    description: ['', [Validators.required]],
  });

  constructor() {
    const source = inject(MAT_DIALOG_DATA) as PriceType | undefined;

    this.sourceValue = source || null;

    if (source)
      this.formGroup.setValue({
        name: source.name,
        description: source.description,
      });
  }

  submit(): void {
    if (this.formGroup.invalid) return this.formGroup.markAllAsTouched();

    const formValue = this.formGroup.getRawValue();

    const context = new HttpContext().set(ENABLE_ALERT, true);

    const response$ = this.isEditing
      ? this._service.updateType(this.sourceValue!.id, formValue, context)
      : this._service.createType(formValue, context);

    response$.subscribe((response) => {
      this._matDialogRef.close(response);
    });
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
            .subscribe(() => this._matDialogRef.close('removed')),
      },
    });
  }
}
