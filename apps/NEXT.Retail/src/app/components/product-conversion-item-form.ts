import { Component, computed, input } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import {
  MAT_FORM_FIELD_DEFAULT_OPTIONS,
  MatFormFieldModule,
} from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { CopiableDirective, IOption } from '@next.client/shared';
import { NumericDirective, NumericPipe } from '@next/d-mat-component';

@Component({
  selector: 'product-conversion-item-form',
  imports: [
    MatFormFieldModule,
    MatInputModule,
    ReactiveFormsModule,
    NumericDirective,
    MatButtonModule,
    MatIconModule,
    CopiableDirective
  ],
  template: `
    @if (isFormReady()) {
    <!--prettier-ignore-->
    @let product = formGroup()!.getRawValue().productOption.ref!;
    @let controls = formGroup()!.controls;

    <p class="mb-3">
      @if (product.code) {
      <span
        class="text-[var(--mat-sys-primary-container)] dark:text-[var(--mat-sys-primary)]"
        d-copiable
        >{{ product.code }}</span
      >
      <span> - </span>
      }
      <span> {{ product.name }} </span>
    </p>

    <div
      class="grid grid-cols-1 sm:grid-cols-[repeat(auto-fill,_minmax(160px,_1fr))] gap-4 mb-4"
    >
      <div class="form-field">
        <label i18n="@@shared.label.quantity">Số lượng</label>
        <mat-form-field class="relative *:!px-1">
          <button
            (click)="decreaseQuantity()"
            mat-icon-button
            class="button-icon !absolute left-0 top-3"
            aria-describedby="Decrease product quantity button"
          >
            <mat-icon>remove</mat-icon>
          </button>

          <input
            matInput
            [formControl]="controls.quantity"
            d-numeric
            class="text-center !px-6"
          />

          <button
            (click)="increaseQuantity()"
            mat-icon-button
            class="button-icon !absolute right-0 top-3"
            aria-describedby="Increase product quantity button"
          >
            <mat-icon>add</mat-icon>
          </button>
        </mat-form-field>
      </div>

      <div class="form-field">
        <label i18n="@@shared.label.unitPrice">Đơn giá</label>
        <mat-form-field class="*:!px-1">
          <input
            matInput
            [formControl]="controls.unitCost"
            class="text-center"
            d-numeric
          />
        </mat-form-field>
      </div>
    </div>

    <textarea
      autocomplete="off"
      class="bg-transparent w-full mb-2 focus-within:outline-none text-sm text-[var(--mat-sys-outline)]"
      i18n-placeholder="@@shared.label.note"
      placeholder="Ghi chú"
      cdkTextareaAutosize
      cdkAutosizeMinRows="1"
      cdkAutosizeMaxRows="5"
      [formControl]="controls.note"
    ></textarea>
    }
  `,
  providers: [
    {
      provide: MAT_FORM_FIELD_DEFAULT_OPTIONS,
      useValue: { subscriptSizing: 'dynamic' },
    },
  ],
  styles: [
    `
      .form-field {
        @apply md:flex grid grid-cols-[88px_1fr] gap-2 first:*:after:content-[':'] first:*:font-medium first:*:text-nowrap;

        mat-form-field {
          @apply h-9 -mt-3 w-full;
        }
      }

      textarea,
      input {
        @apply bg-transparent focus-within:outline-none;
      }

      .button-icon {
        @apply flex items-center;

        mat-icon {
          @apply text-sm/6;
        }

        --mdc-icon-button-state-layer-size: 20px;
      }
    `,
  ],
})
export class ProductConversionItemForm {
  formGroup = input.required<
    FormGroup<{
      productOption: FormControl<IOption>;
      quantity: FormControl<number | string>;
      unitCost: FormControl<number | string>;
      isStockIn: FormControl<boolean>;
      note: FormControl<string | null | undefined>;
    }>
  >({ alias: 'productFormGroup' });

  private readonly _numericPipe = new NumericPipe();

  protected isFormReady = computed(() => !!this.formGroup());

  increaseQuantity(): void {
    const quantityControl = this.formGroup()!.controls.quantity;

    const isStockIn = this.formGroup()!.value.isStockIn;

    let quantity = NumericPipe.parseNumeric(quantityControl.value || 0);
    quantityControl.setValue(
      this._numericPipe.transform(isStockIn ? ++quantity : --quantity)
    );
  }

  decreaseQuantity(): void {
    const quantityControl = this.formGroup()!.controls.quantity;

    const isStockIn = this.formGroup()!.value.isStockIn;

    let quantity = NumericPipe.parseNumeric(quantityControl.value || 0);
    ((isStockIn && quantity > 1) || (!isStockIn && quantity < -1)) &&
      quantityControl.setValue(
        this._numericPipe.transform(isStockIn ? --quantity : ++quantity)
      );
  }
}
