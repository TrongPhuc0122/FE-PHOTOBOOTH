import { Component, inject } from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Category } from '../models/product/product-detail';
import { CategoryService } from '../services/category.service';
import { MatIconModule } from '@angular/material/icon';
import {
  SelectSearchComponent,
  ValidationMessages,
} from '@next/d-mat-component';
import { ENABLE_ALERT, IOption } from '@next.client/shared';
import { SelectOptions } from '../utils/select-options';
import { HttpContext } from '@angular/common/http';
import { DNotification, DNotificationType } from '@next.client/d-mat-kit';
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';

@Component({
  selector: 'category-form',
  imports: [
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    ReactiveFormsModule,
    ValidationMessages,
    MatIconModule,
    SelectSearchComponent,
  ],
  template: `<h2
      mat-dialog-title
      class="!text-xl !font-medium !text-[var(--mat-sys-primary)]"
    >
      {{ title }}
    </h2>

    <mat-dialog-content>
      <form
        class="flex flex-col gap-3 !mt-2 *:w-full *:!min-w-80"
        autocomplete="off"
        [formGroup]="formGroup"
      >
        <mat-form-field>
          <mat-label i18n="@@category.label.name">Tên nhóm</mat-label>
          <input matInput formControlName="name" />
          <mat-error
            d-validation-messages
            i18n-label="@@category.label.name"
            label="Tên nhóm"
          ></mat-error>
        </mat-form-field>

        <mat-form-field>
          <mat-label i18n="@@category.label.parent">Nhóm cha</mat-label>
          <d-select-search
            [options]="selectOptions.category"
            filterKey="text"
            validatorKey="value"
            formControlName="parentOption"
          ></d-select-search>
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
        aria-describedby="Delete category button"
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
        aria-describedby="Save changes to category button"
      >
        <mat-icon>save</mat-icon>
        <span i18n="@@button.submit">Lưu</span>
      </button>
    </mat-dialog-actions> `,
})
export class CategoryForm {
  private _service = inject(CategoryService);
  private _matDialogRef = inject(MatDialogRef);
  private _notification = inject(DNotification);
  readonly selectOptions = inject(SelectOptions);

  readonly sourceValue: Category | null;

  get isEditing() {
    return !!this.sourceValue;
  }

  get title() {
    return this.isEditing
      ? $localize`:@@category.title.update:Chỉnh sửa nhóm hàng`
      : $localize`:@@category.title.create:Thêm nhóm hàng`;
  }

  formGroup = new FormGroup({
    name: new FormControl('', {
      validators: [Validators.required, Validators.maxLength(250)],
      nonNullable: true,
    }),
    parentOption: new FormControl<IOption | null>(null),
  });

  constructor() {
    const source = inject(MAT_DIALOG_DATA) as Category | undefined;

    this.sourceValue = source || null;

    if (source) this.setFormValue(source);
  }

  submit(): void {
    if (this.formGroup.invalid) return this.formGroup.markAllAsTouched();

    const formValue = this.formGroup.getRawValue();

    const requestBody = {
      name: formValue.name,
      parentId: formValue.parentOption?.value,
    };

    const context = new HttpContext().set(ENABLE_ALERT, true);

    const response$ = this.isEditing
      ? this._service.update(this.sourceValue!.id, requestBody, context)
      : this._service.create(requestBody, context);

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

  private setFormValue(source: Category) {
    this.formGroup.setValue({
      name: source.name,
      parentOption: source.parent
        ? {
            text: source.parent.name,
            value: source.parent.id,
            ref: source.parent,
          }
        : null,
    });
  }
}
