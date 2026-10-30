import { Component, inject } from '@angular/core';
import { DeliveryPartnerService } from '../services/delivery-partner.service';
import { DeliveryPartner } from '../models/partner/delivery-partner';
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
import { HttpContext } from '@angular/common/http';
import { ENABLE_ALERT } from '@next.client/shared';
import { DNotification, DNotificationType } from '@next.client/d-mat-kit';
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';

@Component({
  selector: 'delivery-partner-form',
  imports: [
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    ReactiveFormsModule,
    ValidationMessages,
    MatIconModule,
  ],
  template: `<h2
      mat-dialog-title
      class="!text-xl !font-medium !text-[var(--mat-sys-primary)]"
    >
      {{ title }}
    </h2>

    <mat-dialog-content>
      <form
        class="!mt-2 flex flex-col gap-2"
        autocomplete="off"
        [formGroup]="formGroup"
      >
        <mat-form-field>
          <mat-label i18n="@@delivery.label.name"
            >Tên đơn vị vận chuyển</mat-label
          >
          <input matInput formControlName="name" />
          <mat-error
            d-validation-messages
            i18n-label="@@delivery.label.name"
            label="Tên đơn vị vận chuyển"
          ></mat-error>
        </mat-form-field>

        <mat-form-field>
          <mat-label i18n="@@shared.label.description">Mô tả</mat-label>
          <input matInput formControlName="description" />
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

      @if (isEditing) {
      <button
        mat-button
        class="error"
        (click)="remove()"
        aria-describedby="Delete delivery partner button"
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
        aria-describedby="Save changes to delivery partner button"
      >
        <mat-icon>save</mat-icon>
        <span i18n="@@button.submit">Lưu</span>
      </button>
    </mat-dialog-actions> `,
})
export class DeliveryPartnerForm {
  private _service = inject(DeliveryPartnerService);
  private _matDialogRef = inject(MatDialogRef);
  private _notification = inject(DNotification);

  readonly sourceValue: DeliveryPartner | null;

  get isEditing() {
    return !!this.sourceValue;
  }

  get title() {
    return this.isEditing
      ? $localize`:@@delivery.label.update:Chỉnh sửa đối tác giao hàng`
      : $localize`:@@delivery.label.create:Thêm đối tác giao hàng`;
  }

  formGroup = new FormGroup({
    name: new FormControl<string>('', {
      validators: [Validators.required, Validators.maxLength(250)],
      nonNullable: true,
    }),
    description: new FormControl('', [Validators.maxLength(250)]),
  });

  constructor() {
    const source = inject(MAT_DIALOG_DATA) as DeliveryPartner | undefined;

    this.sourceValue = source || null;

    if (source) this.setFormValue(source);
  }

  submit(): void {
    if (this.formGroup.invalid) return this.formGroup.markAllAsTouched();
    const context = new HttpContext().set(ENABLE_ALERT, true);

    const formValue = this.formGroup.getRawValue();

    const response$ = this.isEditing
      ? this._service.update(this.sourceValue!.id, formValue, context)
      : this._service.create(formValue, context);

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

  private setFormValue(source: DeliveryPartner) {
    this.formGroup.setValue({
      name: source.name,
      description: source.description || null,
    });
  }
}
