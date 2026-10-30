import {
  Component,
  inject,
} from '@angular/core';
import { FinanceFundService } from '../services/finance-fund.service';
import { FinanceFund } from '../models/transaction/finance-fund';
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
import {
  ValidationMessages,
  NumericDirective,
  NumericPipe,
} from '@next/d-mat-component';
import { HttpContext } from '@angular/common/http';
import { ENABLE_ALERT } from '@next.client/shared';
import { DNotification, DNotificationType } from '@next.client/d-mat-kit';
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';

@Component({
  selector: 'finance-fund-form',
  imports: [
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    ReactiveFormsModule,
    ValidationMessages,
    MatIconModule,
    NumericDirective,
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
        class="!mt-2 flex flex-col gap-2 py-1 *:w-full sm:min-w-80"
        autocomplete="off"
        [formGroup]="formGroup"
      >
        <mat-form-field>
          <mat-label i18n="@@fund.label.name">Tên sổ quỹ</mat-label>
          <input matInput formControlName="name" />
          <mat-error
            d-validation-messages
            i18n-label="@@fund.label.name"
            label="Tên sổ quỹ"
          ></mat-error>
        </mat-form-field>

        <mat-form-field>
          <mat-label i18n="@@fund.label.initialAmount">Quỹ đầu kì</mat-label>
          <input matInput [formControl]="initialFundControl" d-numeric />
          <mat-error
            d-validation-messages
            i18n-label="@@fund.label.initialAmount"
            label="Quỹ đầu kì"
          ></mat-error>
        </mat-form-field>

        <mat-form-field>
          <mat-label i18n="@@shared.label.description">Mô tả</mat-label>
          <textarea matInput formControlName="description"></textarea>
          <mat-error
            d-validation-messages
            i18n-label="@@shared.label.description"
            label="Mô tả"
          ></mat-error>
        </mat-form-field>
      </form>
    </mat-dialog-content>

    <mat-dialog-actions>
      <button mat-button mat-dialog-close>Đóng</button>

      @if (isEditing) {
      <button
        mat-button
        class="error"
        (click)="remove()"
        aria-describedby="Delete fund type button"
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
        aria-describedby="Save changes to fund type button"
      >
        <mat-icon>save</mat-icon>
        <span i18n="@@button.submit">Lưu</span>
      </button>
    </mat-dialog-actions>
  `,
})
export class FinanceFundForm {
  private _service = inject(FinanceFundService);
  private _matDialogRef = inject(MatDialogRef);
  private _notification = inject(DNotification);

  readonly sourceValue: FinanceFund | null;

  get isEditing() {
    return !!this.sourceValue;
  }

  get title() {
    return this.isEditing
      ? $localize`:@@fund.title.update:Chỉnh sửa sổ quỹ`
      : $localize`:@@fund.title.create:Thêm sổ quỹ`;
  }

  //#region Form Controls
  initialFundControl = new FormControl<number | string>(0, {
    nonNullable: true,
  });

  formGroup: FormGroup<{
    name: FormControl<string>;
    description: FormControl<string | null>;
    initialFund?: FormControl<string | number>;
  }> = new FormGroup({
    name: new FormControl<string>('', {
      validators: [Validators.required, Validators.maxLength(250)],
      nonNullable: true,
    }),
    description: new FormControl('', [Validators.maxLength(250)]),
  });
  //#endregion

  constructor() {
    const source = inject(MAT_DIALOG_DATA) as FinanceFund | undefined;

    this.sourceValue = source || null;

    if (source) this.setFormValue(source);

    this.configureReactiveForm();
  }

  submit(): void {
    if (this.formGroup.invalid) return this.formGroup.markAllAsTouched();

    const formValue = this.formGroup.getRawValue();

    const context = new HttpContext().set(ENABLE_ALERT, true);

    const response$ = this.isEditing
      ? this._service.update(this.sourceValue!.id, formValue, context)
      : this._service.create(
          {
            ...formValue,
            initialFund: NumericPipe.parseNumeric(formValue.initialFund || 0),
          },
          context
        );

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
            .delete(source.id)
            .subscribe(() => this._matDialogRef.close('removed')),
      },
    });
  }

  private configureReactiveForm(): void {
    if (this.isEditing) {
      this.initialFundControl.disable();
    } else {
      this.initialFundControl.enable();
      this.formGroup.addControl('initialFund', this.initialFundControl);
    }
  }

  private setFormValue(source: FinanceFund) {
    this.formGroup.setValue({
      name: source.name,
      description: source.description || null,
    });

    this.initialFundControl.setValue(source.initialFund || 0);
  }
}
