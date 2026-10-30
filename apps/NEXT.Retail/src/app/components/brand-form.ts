import { Component, inject } from '@angular/core';
import { FormControl, Validators, ReactiveFormsModule } from '@angular/forms';
import { Brand } from '../models/product/product-detail';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { ValidationMessages } from '@next/d-mat-component';
import { BrandService } from '../services/brand.service';
import { HttpContext } from '@angular/common/http';
import { ENABLE_ALERT } from '@next.client/shared';
import { DNotification, DNotificationType } from '@next.client/d-mat-kit';
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';

@Component({
  selector: 'brand-form',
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

    <form mat-dialog-content autocomplete="off">
      <mat-form-field class="w-full">
        <input
          matInput
          [formControl]="nameControl"
          placeholder="Tên thương hiệu"
          i18n-placeholder="@@brand.label.name"
        />
        <mat-error
          d-validation-messages
          label="Tên thương hiệu"
          i18n-label="@@brand.label.name"
        ></mat-error>
      </mat-form-field>
    </form>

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
export class BrandForm {
  private _service = inject(BrandService);
  private _matDialogRef = inject(MatDialogRef);
  private _notification = inject(DNotification);

  readonly sourceValue: Brand | null;

  get isEditing() {
    return !!this.sourceValue;
  }

  get title() {
    return this.isEditing
      ? $localize`:@@brand.title.update:Chỉnh sửa thương hiệu`
      : $localize`:@@brand.title.add:Thêm thương hiệu`;
  }

  nameControl = new FormControl<string>('', {
    validators: [Validators.required, Validators.maxLength(250)],
    nonNullable: true,
  });

  constructor() {
    const source = inject(MAT_DIALOG_DATA) as Brand | undefined;

    this.sourceValue = source || null;

    if (source) this.nameControl.setValue(source.name);
  }

  submit(): void {
    if (this.nameControl.invalid) return this.nameControl.markAllAsTouched();

    const context = new HttpContext().set(ENABLE_ALERT, true);

    const response$ = this.isEditing
      ? this._service.update(
          this.sourceValue!.id,
          {
            name: this.nameControl.value,
          },
          context
        )
      : this._service.create(this.nameControl.value, context);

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
            .delete(source, new HttpContext().set(ENABLE_ALERT, true))
            .subscribe(() => this._matDialogRef.close()),
      },
    });
  }
}
