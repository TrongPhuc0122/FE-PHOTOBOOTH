import { Component, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Position } from '../models/product/product-detail';
import { PositionService } from '../services/position.service';
import { MatButtonModule } from '@angular/material/button';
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
  selector: 'position-form',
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
          i18n-placeholder="@@position.label.name"
          placeholder="Tên vị trí"
        />
        <mat-error
          d-validation-messages
          i18n-label="@@position.label.name"
          label="Tên vị trí"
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
        aria-describedby="Delete position button"
      >
        <mat-icon>delete</mat-icon>
        <span i18n="@@button.remove">Xóa</span>
      </button>
      }

      <button
        mat-button
        cdkFocusInitial
        class="success"
        (click)="submit()"
        aria-describedby="Save changes to position button"
      >
        <mat-icon>save</mat-icon>
        <span i18n="@@button.submit">Lưu</span>
      </button>
    </mat-dialog-actions>
  `,
})
export class PositionForm {
  private _service = inject(PositionService);
  private _matDialogRef = inject(MatDialogRef);
  private _notification = inject(DNotification);

  readonly sourceValue: Position | null;

  get isEditing() {
    return !!this.sourceValue;
  }

  get title() {
    return this.isEditing
      ? $localize`:@@position.title.update:Chỉnh sửa vị trí`
      : $localize`:@@position.title.create:Thêm vị trí`;
  }

  nameControl = new FormControl('', {
    validators: [Validators.required, Validators.maxLength(250)],
    nonNullable: true,
  });

  constructor() {
    const source = inject(MAT_DIALOG_DATA) as Position | undefined;

    this.sourceValue = source || null;

    if (source) this.nameControl.setValue(source.name);
  }

  submit(): void {
    if (this.nameControl.invalid) return this.nameControl.markAsTouched();

    const context = new HttpContext().set(ENABLE_ALERT, true);

    const response$ = this.isEditing
      ? this._service.update(
          this.sourceValue!.id,
          { name: this.nameControl.value },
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
            .delete(source.id, new HttpContext().set(ENABLE_ALERT, true))
            .subscribe(() => this._matDialogRef.close()),
      },
    });
  }
}
