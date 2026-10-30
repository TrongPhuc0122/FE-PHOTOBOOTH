import { Component, input, output, signal } from '@angular/core';
import { FormGroup, FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { BatchProduct } from '../models/transaction/product-import';
import { RouterModule } from '@angular/router';
import { MatMenuModule } from '@angular/material/menu';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  combineLatest,
  map,
  pairwise,
  startWith,
  Subject,
  takeUntil,
  tap,
} from 'rxjs';
import {
  trigger,
  state,
  style,
  transition,
  animate,
} from '@angular/animations';
import { MatTooltipModule } from '@angular/material/tooltip';
import {
  DateTimePickerComponent,
  NumericDirective,
  NumericPipe,
  PopoverDirective,
} from '@next/d-mat-component';
import { maxValidator, minValidator } from '@next/d-mat-component';

@Component({
  selector: 'product-import-batch-form',
  imports: [
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    RouterModule,
    DateTimePickerComponent,
    ReactiveFormsModule,
    MatMenuModule,
    NumericDirective,
    NumericPipe,
    PopoverDirective,
    MatButtonToggleModule,
    MatTooltipModule,
  ],
  template: `
    <form
      class="transition-all rounded-md border border-[var(--mat-sys-outline-variant)] hover:border-[var(--mat-sys-primary-container)]
      text-xs lg:text-sm px-3
      flex flex-col"
      [class]="
        formGroup.invalid
          ? '!border-[var(--mat-sys-error-container)] hover:!border-[var(--mat-sys-error)]'
          : ''
      "
      autocomplete="off"
    >
      <div class="flex items-start flex-wrap justify-end gap-x-3 mb-2">
        <section class="flex max-w-52 gap-1 -ml-2">
          <button
            mat-icon-button
            class="scale-75 md:mt-[2px] max-w-[40px]"
            aria-describedby="Remove product button"
            type="button"
            (click)="remove.emit(index())"
          >
            <mat-icon class="scale-[1.1]">delete</mat-icon>
          </button>

          <div class="my-[12px] me-3 max-w-5">
            <span>{{ index() + 1 }}</span>
          </div>
        </section>

        @if (codeControl.value) {
        <mat-form-field
          class="*:!px-1 sm:!w-36 max-w-20 max-sm:flex-grow basis-96 sm:basis-32 md:basis-36 order-3 sm:order-2"
          matTooltip="Mã lô hàng"
        >
          <input
            matInput
            i18n-placeholder="@@shared.placeholder.autoCode"
            placeholder="Mã tự động"
            [formControl]="codeControl"
            class="!text-xs lg:!text-sm"
            readonly
          />
        </mat-form-field>
        } @let _product = batch().product;

        <section
          class="flex-1 sm:basis-[232px] grid grid-cols-2 gap-x-3 mt-[12px] order-2 sm:order-3"
        >
          <a
            class="text-[var(--mat-sys-primary)] overflow-hidden"
            [routerLink]="['/product', 'list', _product.code]"
            >{{ _product.code }}</a
          >
          <span>{{ _product.name }} </span>
        </section>

        <section
          class="basis-[32rem] flex items-start justify-end gap-x-3 order-4 max-w-full sm:max-w-[32rem]"
        >
          <mat-form-field
            class="*:!px-1 basis-24"
            i18n-matTooltip="@@shared.label.expiry"
            matTooltip="Hạn sử dụng"
          >
            <d-datetime
              i18n-placeholder="@@shared.label.expiry"
              placeholder="Hạn sử dụng"
              [triggerClass]="'!text-xs max-md:mt-1 lg:!text-sm'"
              [formControl]="expiryDateControl"
              aria-describedby="Expiry date"
            ></d-datetime>
          </mat-form-field>

          <mat-form-field
            class="*:!px-0 basis-32 max-sm:!min-w-28 max-sm:flex-grow"
            aria-autocomplete="none"
            i18n-matTooltip="@@shared.label.quantity"
            matTooltip="Số lượng"
          >
            <button
              (click)="decreaseQuantity()"
              mat-icon-button
              matPrefix
              type="button"
              class="scale-[0.6]"
              aria-describedby="Decrease product quantity button"
            >
              <mat-icon>remove</mat-icon>
            </button>
            <input
              matInput
              d-numeric
              [formControl]="quantityControl"
              class="text-center !text-xs lg:!text-sm"
            />
            <button
              (click)="increaseQuantity()"
              mat-icon-button
              matSuffix
              type="button"
              class="scale-[0.6]"
              aria-describedby="Increase product quantity button"
            >
              <mat-icon>add</mat-icon>
            </button>
          </mat-form-field>

          <mat-form-field
            class="*:!px-1 basis-20"
            aria-autocomplete="none"
            [matMenuTriggerFor]="popupPrice"
            (menuOpened)="unitPriceInput.focus()"
            i18n-matTooltip="@@shared.label.unitPrice"
            matTooltip="Đơn giá"
          >
            <input
              matInput
              d-numeric
              class="text-center !text-xs lg:!text-sm"
              [formControl]="priceControl"
              [readonly]="true"
            />
          </mat-form-field>

          <mat-menu d-popover #popupPrice>
            <div class="grid grid-cols-[80px_1fr] px-5 mb-3">
              <h4 class="mt-3" i18n="@@shared.label.unitPrice">Đơn giá</h4>
              <mat-form-field aria-autocomplete="none">
                <input
                  #unitPriceInput
                  matInput
                  d-numeric
                  [formControl]="unitPriceControl"
                  class="text-end"
                />
              </mat-form-field>
              <h4 class="mt-3" i18n="@@shared.label.discount">Giảm giá</h4>
              <div>
                <mat-form-field class="w-36" aria-autocomplete="none">
                  <input
                    matInput
                    d-numeric
                    [formControl]="discountControl"
                    class="text-end"
                  />
                </mat-form-field>
                <mat-button-toggle-group
                  class="h-6"
                  [hideSingleSelectionIndicator]="true"
                  [formControl]="discountByControl"
                >
                  <mat-button-toggle
                    class="flex items-center"
                    value="$"
                    [checked]="true"
                    >$</mat-button-toggle
                  >
                  <mat-button-toggle class="flex items-center" value="%"
                    >%</mat-button-toggle
                  >
                </mat-button-toggle-group>
              </div>
            </div>
          </mat-menu>

          <strong
            class="mt-[14px] basis-20 text-center"
            i18n-matTooltip="@@productImport.label.productSubtotal"
            matTooltip="Thành tiền"
          >
            {{ totalPrice() | numeric }}
          </strong>

          <mat-form-field
            class="*:!px-1 basis-20"
            aria-autocomplete="none"
            matTooltip="VAT"
          >
            <input
              matInput
              d-numeric
              class="text-center !text-xs lg:!text-sm"
              [formControl]="vatControl"
            />
          </mat-form-field>
        </section>
      </div>

      <div
        class="relative sm:ml-[64px] mt-2 mb-2"
        [@noteEditorExpand]="toggleNoteEditor() ? 'expanded' : 'collapsed'"
      >
        <mat-icon
          class="absolute -left-6 -top-[3px] scale-[0.65] scale-x-[-0.65] text-[var(--mat-sys-outline-variant)]"
          [class]="!!noteControl.value ? '!hidden' : ''"
          >edit</mat-icon
        >
        <textarea
          matInput
          class="bg-transparent w-full focus-within:outline-none text-xs sm:text-sm h-full min-h-5"
          [class]="
            toggleNoteEditor()
              ? ''
              : '!text-[var(--mat-sys-outline)] !resize-none'
          "
          i18n-placeholder="@@shared.label.description"
          placeholder="Mô tả"
          [formControl]="noteControl"
          [readonly]="!toggleNoteEditor()"
          (focusin)="toggleNoteEditor.set(true)"
          (focusout)="toggleNoteEditor.set(false)"
        ></textarea>
      </div>
    </form>
  `,
  animations: [
    trigger('noteEditorExpand', [
      state('collapsed, void', style({ height: '20px', minHeight: '20px' })),
      state('expanded', style({ height: '*' })),
      transition(
        'expanded <=> collapsed',
        animate('225ms cubic-bezier(0.4, 0.0, 0.2, 1)')
      ),
    ]),
  ],
})
export class ProductImportBatchForm {
  private readonly _numericPipe = new NumericPipe();

  remove = output<number>();
  updated = output<Partial<BatchProduct>>();

  index = input.required<number>();
  batch = input.required<BatchProduct>();

  toggleNoteEditor = signal<boolean>(false);

  //#region Form Controls
  codeControl = new FormControl<string | null>(null);
  expiryDateControl = new FormControl<Date | null>(null);
  quantityControl = new FormControl<number>(1, [minValidator(1)]);
  unitPriceControl = new FormControl<number>(0, [minValidator(0)]);
  discountControl = new FormControl<number>(0, [minValidator(0)]);
  priceControl = new FormControl<number>(0, [minValidator(0)]);
  discountByControl = new FormControl<'$' | '%'>('$');
  vatControl = new FormControl<number>(0, [minValidator(0)]);
  noteControl = new FormControl<string | null>(null);
  formGroup = new FormGroup({
    code: this.codeControl,
    expiryDate: this.expiryDateControl,
    quantity: this.quantityControl,
    unitPrice: this.unitPriceControl,
    price: this.priceControl,
    discount: this.discountControl,
    discountBy: this.discountByControl,
    vat: this.vatControl,
    note: this.noteControl,
  });
  //#endregion

  price = toSignal(
    combineLatest([
      this.unitPriceControl.valueChanges.pipe(startWith(0)),
      this.discountControl.valueChanges.pipe(startWith(0)),
      this.discountByControl.valueChanges.pipe(startWith('$')),
    ]).pipe(
      map(([price, discount, by]): [number, number, '$' | '%'] => [
        NumericPipe.parseNumeric(price || 0),
        NumericPipe.parseNumeric(discount || 0),
        by || ('$' as any),
      ]),
      map(([price, discount, by]) =>
        by === '$' ? price - discount : price - (price * discount) / 100
      ),
      tap((price) =>
        this.priceControl.setValue(this._numericPipe.transform(price) as any)
      )
    )
  );

  totalPrice = toSignal(
    combineLatest([
      this.quantityControl.valueChanges.pipe(startWith(0)),
      this.unitPriceControl.valueChanges.pipe(startWith(0)),
      this.discountControl.valueChanges.pipe(startWith(0)),
      this.discountByControl.valueChanges.pipe(startWith('$')),
    ]).pipe(
      map(([quantity]) => [NumericPipe.parseNumeric(quantity || 0)]),
      map(([quantity]) => quantity * (this.price() || 0)),
      map((value) => value.toFixed(1))
    )
  );

  destroy$ = new Subject<void>();

  ngOnInit(): void {
    //#region On Product Discount By Change
    const maxVldt: any = maxValidator(100);
    this.discountByControl.valueChanges
      .pipe(
        takeUntil(this.destroy$),
        startWith('$'),
        tap((by) =>
          by === '%'
            ? this.discountControl.addValidators(maxVldt)
            : this.discountControl.removeValidators(maxVldt)
        ),
        pairwise()
      )
      .subscribe(([prev, current]) => {
        const preDiscount = NumericPipe.parseNumeric(
          this.discountControl.value || 0
        );
        const unitPrice = NumericPipe.parseNumeric(
          this.unitPriceControl.value || 0
        );

        if (prev === '$' && current === '%') {
          this.discountControl.setValue(
            this._numericPipe.transform(
              ((preDiscount * 100) / unitPrice).toFixed(2)
            ) as any
          );
        } else if (prev === '%' && current === '$') {
          this.discountControl.setValue(
            this._numericPipe.transform(
              ((preDiscount * unitPrice) / 100).toFixed(2)
            ) as any
          );
        }
      });
    //#endregion

    //#region Seeding values
    this.expiryDateControl.setValue(this.batch().expiryDate || null);
    this.codeControl.setValue(this.batch().code || null);
    this.quantityControl.setValue(
      this._numericPipe.transform(this.batch().quantity) as any
    );
    this.discountByControl.setValue(this.batch().discountBy);
    this.unitPriceControl.setValue(
      this._numericPipe.transform(this.batch().unitPrice) as any
    );
    this.discountControl.setValue(
      this._numericPipe.transform(this.batch().discount) as any
    );
    this.vatControl.setValue(
      this._numericPipe.transform(this.batch().vat) as any
    );
    this.noteControl.setValue(this.batch().note || '');
    //#endregion

    //#region Submit data to batch product model
    this.formGroup.valueChanges
      .pipe(startWith(this.formGroup.value), takeUntil(this.destroy$))
      .subscribe((form) => {
        const data: Partial<BatchProduct> = {
          ...form,
          expiryDate: form.expiryDate as Date,
          quantity: NumericPipe.parseNumeric(form.quantity || 0),
          unitPrice: NumericPipe.parseNumeric(form.unitPrice || 0),
          discount: NumericPipe.parseNumeric(form.discount || 0),
          discountBy: form.discountBy as '$' | '%',
          vat: NumericPipe.parseNumeric(form.vat || 0),
          note: form.note as string,
          code: form.code as string,
        };

        this.updated.emit(data);
      });
    //#endregion
  }

  increaseQuantity(): void {
    let quantity = NumericPipe.parseNumeric(this.quantityControl.value || 0);
    this.quantityControl.setValue(
      this._numericPipe.transform(++quantity) as any
    );
  }

  decreaseQuantity(): void {
    let quantity = NumericPipe.parseNumeric(this.quantityControl.value || 0);
    quantity > 1
      ? this.quantityControl.setValue(
          this._numericPipe.transform(--quantity) as any
        )
      : null;
  }

  focusVia(input: HTMLInputElement) {
    setTimeout(() => input.focus(), 0);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
