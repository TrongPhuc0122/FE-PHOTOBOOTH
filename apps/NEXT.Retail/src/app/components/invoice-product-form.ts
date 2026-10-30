import { Component, inject, input, output, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatMenuModule } from '@angular/material/menu';
import {
  trigger,
  state,
  style,
  transition,
  animate,
} from '@angular/animations';
import {
  combineLatest,
  map,
  startWith,
  Subject,
  takeUntil,
  tap,
  pairwise,
  BehaviorSubject,
} from 'rxjs';
import { Price } from '../models/product/product-price';
import { MatButtonToggleModule } from '@angular/material/button-toggle';

import { toSignal } from '@angular/core/rxjs-interop';
import {
  InvoiceProduct,
  InvoiceProductOption,
} from '../models/transaction/invoice';
import { OverlayModule } from '@angular/cdk/overlay';
import { RouterModule } from '@angular/router';
import {
  maxValidator,
  minValidator,
  NumericDirective,
  NumericPipe,
  PopoverDirective,
  PopupComponent,
  SelectSearchComponent,
} from '@next/d-mat-component';
import { InvoiceProductComboForm } from './invoice-product-combo-form';
import { SelectOptions } from '../utils/select-options';
import { IOption } from '@next.client/shared';

@Component({
  selector: 'invoice-product',
  imports: [
    MatIconModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    NumericDirective,
    ReactiveFormsModule,
    NumericPipe,
    MatMenuModule,
    PopoverDirective,
    SelectSearchComponent,
    MatButtonToggleModule,
    PopupComponent,
    OverlayModule,
    RouterModule,
    InvoiceProductComboForm
],
  template: `
    @let _product = product();
    <article
      class="transition-all rounded-lg border border-[var(--mat-sys-outline-variant)] hover:border-[var(--mat-sys-primary-container)]
      text-xs md:text-sm px-1 flex flex-col"
      [class]="
        formGroup.invalid
          ? '!border-[var(--mat-sys-error-container)] hover:!border-[var(--mat-sys-error)]'
          : ''
      "
    >
      <div class="grid grid-cols-[40px_20px_1fr_100px] xl:flex">
        <button
          mat-icon-button
          class="scale-75 md:mt-[2px]"
          aria-describedby="Remove product button"
          (click)="remove.emit(index())"
        >
          <mat-icon class="scale-[1.1]">delete</mat-icon>
        </button>

        <div class="my-[12px] me-3 max-w-5">
          <span>{{ index() + 1 }}</span>
        </div>

        <section class="flex-1 flex gap-3 my-[12px]">
          <a
            class="text-[var(--mat-sys-primary)]"
            [routerLink]="['/product', 'list', _product.productCode]"
            target="_blank"
          >
            {{ _product.productCode }}
          </a>
          <span class="flex-1 lg:min-w-52">{{ _product.productName }} </span>
        </section>

        <section
          class="max-w-72 sm:max-w-[360px] flex gap-3 justify-end xl:justify-normal justify-self-end  xl:mt-2 me-3 md:me-0 
            col-span-4 md:col-span-3 xl:col-span-1 order-5 xl:order-4 mb-3 xl:mb-0"
        >
          <mat-form-field
            class="h-9 -mt-3"
            aria-autocomplete="none"
            #CdkOverlayOrigin="cdkOverlayOrigin"
            cdkOverlayOrigin
          >
            <button
              (click)="decreaseQuantity(_product)"
              mat-icon-button
              matPrefix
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
              (click)="increaseQuantity(_product)"
              mat-icon-button
              matSuffix
              class="scale-[0.6]"
              aria-describedby="Increase product quantity button"
            >
              <mat-icon>add</mat-icon>
            </button>
          </mat-form-field>

          <d-popup
            [cdkOverlayOrigin]="CdkOverlayOrigin"
            [position]="[
              {
                originX: 'center',
                originY: 'bottom',
                overlayX: 'center',
                overlayY: 'top',
              }
            ]"
          >
            @if (_product.stock !== undefined) {
            <div
              class="p-2 rounded-lg shadow-md z-10 bg-[var(--mat-sys-surface)] text-xs w-full"
            >
              <span
                ><span
                  i18n="@@shared.label.stock"
                  class="mr-1 after:content-[':']"
                  >Tồn kho</span
                >{{ _product.stock | numeric }}</span
              >
            </div>
            }
          </d-popup>

          <mat-form-field
            class="h-9 -mt-3"
            aria-autocomplete="none"
            [matMenuTriggerFor]="popupPrice"
            (menuOpened)="focusVia(inputUnitPrice)"
          >
            <input
              matInput
              d-numeric
              [formControl]="priceControl"
              class="text-center !text-xs lg:!text-sm"
              [readonly]="true"
            />
          </mat-form-field>

          <mat-menu d-popover #popupPrice>
            <div class="grid grid-cols-[80px_1fr] px-5 mb-3">
              <!-- prettier-ignore -->
              <h4 class="mt-3" i18n="@@shared.label.priceType">Bảng giá</h4>
              <mat-form-field aria-autocomplete="none">
                <d-select-search
                  inputClass="text-end"
                  [options]="productPriceOptionsSource()"
                  [formControl]="priceTypeControl"
                  filterKey="text"
                  validatorKey="value"
                  (selectionChange)="setPriceByType($event)"
                ></d-select-search>
              </mat-form-field>
              <!-- prettier-ignore -->
              <h4 class="mt-3" i18n="@@shared.label.unitPrice">Đơn giá</h4>
              <mat-form-field aria-autocomplete="none">
                <input
                  #inputUnitPrice
                  matInput
                  d-numeric
                  [formControl]="unitPriceControl"
                  class="text-end"
                />
              </mat-form-field>
              <!-- prettier-ignore -->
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
              <h4 class="mt-3" i18n="@@shared.label.sellingPrice">Giá bán</h4>
              <mat-form-field aria-autocomplete="none">
                <input
                  matInput
                  d-numeric
                  [formControl]="priceControl"
                  class="text-end"
                  [readonly]="true"
                />
              </mat-form-field>
            </div>
          </mat-menu>

          <strong class="mt-1 basis-40 text-center">{{
            totalPrice() | numeric
          }}</strong>
        </section>

        <section
          class="max-w-25 flex gap-2 ps-2 order-4 xl:order-5 scale-75 md:scale-[0.8]"
        >
          <button
            mat-icon-button
            aria-describedby="Add combo product button"
            (click)="addComboProduct(_product)"
          >
            <mat-icon>add</mat-icon>
          </button>

          <button
            mat-icon-button
            aria-describedby="Toggle note editor button"
            (click)="toggleNoteEditor.set(!toggleNoteEditor())"
          >
            <mat-icon>edit</mat-icon>
          </button>
        </section>
      </div>

      <mat-form-field
        [class.mb-2]="toggleNoteEditor()"
        class="mx-4"
        [@noteEditorExpand]="toggleNoteEditor() ? 'expanded' : 'collapsed'"
      >
        <textarea
          matInput
          i18n-placeholder="@@shared.label.note"
          placeholder="Ghi chú"
          [formControl]="noteControl"
        ></textarea>
      </mat-form-field>

      <section>
        @for (product of this.comboControl.value; track product.id; let index =
        $index) {
        <invoice-product-combo-form
          [product]="product"
          [index]="index"
          (remove)="removeCombo(_product, index)"
          (updated)="updateComboValue($event, index)"
        ></invoice-product-combo-form>
        }
      </section>
    </article>
  `,
  animations: [
    trigger('noteEditorExpand', [
      state('collapsed, void', style({ height: '0px', minHeight: '0' })),
      state('expanded', style({ height: '*' })),
      transition(
        'expanded <=> collapsed',
        animate('225ms cubic-bezier(0.4, 0.0, 0.2, 1)')
      ),
    ]),
  ],
})
export class InvoiceProductForm {
  remove = output<number>();
  updated = output<Partial<InvoiceProductOption>>();

  private readonly _numericPipe = new NumericPipe();
  protected readonly selectOptions = inject(SelectOptions);

  product = input.required<InvoiceProductOption>();
  index = input.required<number>();

  productPriceOptionsSource = () =>
    this.selectOptions.productPrice(this.product().id!);

  toggleNoteEditor = signal<boolean>(false);

  quantityControl = new FormControl<number>(1, [minValidator(1)]);
  unitPriceControl = new FormControl<number>(0, [minValidator(0)]);
  priceTypeControl = new FormControl<IOption<Price> | null>(null);
  priceControl = new FormControl<number>(0, [minValidator(0)]);
  discountControl = new FormControl<number>(0, [minValidator(0)]);
  discountByControl = new FormControl<'$' | '%'>('$');
  noteControl = new FormControl<string>('');
  comboControl = new FormControl<InvoiceProduct[]>([]);
  totalPrice = toSignal(
    combineLatest([
      this.quantityControl.valueChanges.pipe(startWith(0)),
      this.priceControl.valueChanges.pipe(startWith(0)),
    ]).pipe(
      map(([quantity, price]) => [
        NumericPipe.parseNumeric(quantity || 0),
        NumericPipe.parseNumeric(price || 0),
      ]),
      map(([quantity, price]) => quantity * price)
    )
  );
  private readonly _comboChange$ = new BehaviorSubject<
    [Partial<InvoiceProduct>, number]
  >([{}, -1]);
  formGroup = new FormGroup({
    quantity: this.quantityControl,
    unitPrice: this.unitPriceControl,
    price: this.priceControl,
    discountBy: this.discountByControl,
    discount: this.discountControl,
    priceType: this.priceTypeControl,
    note: this.noteControl,
    combo: this.comboControl,
  });
  quantity = toSignal(
    combineLatest([this.quantityControl.valueChanges, this._comboChange$]).pipe(
      map(
        ([quantity, _]) =>
          NumericPipe.parseNumeric(quantity || 0) +
          this.product().combo.reduce(
            (total: number, p: InvoiceProduct) => (total += p.quantity),
            0
          )
      )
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

    //#region On Product Unit Price / Discount / Discount By Change --> Update Price
    combineLatest([
      this.unitPriceControl.valueChanges.pipe(startWith(0)),
      this.discountControl.valueChanges.pipe(startWith(0)),
      this.discountByControl.valueChanges.pipe(startWith('$')),
    ])
      .pipe(
        takeUntil(this.destroy$),
        map(([unitPrice, discount, discountBy]): (number | '$' | '%')[] => [
          NumericPipe.parseNumeric(unitPrice || 0),
          NumericPipe.parseNumeric(discount || 0),
          discountBy as '$' | '%',
        ]),
        tap(([unitPrice, discount, discountBy]) => {
          // On Unit Price Change
          const index = (this.product().prices || []).findIndex(
            (p) => p.price === unitPrice
          );
          if (index === -1) {
            this.priceTypeControl.setValue(null);
            this.product().priceId = undefined;
            this.product().priceName = undefined;
          } else {
            const priceType = this.product().prices[index];
            this.priceTypeControl.setValue({
              text: priceType.typeName,
              value: priceType.typeId,
              ref: priceType,
            });
          }
        })
      )
      .subscribe(
        ([unitPrice, discount, discountBy]: (number | '$' | '%')[]) => {
          const discountValue =
            discountBy === '$'
              ? (discount as number)
              : ((unitPrice as number) * (discount as number)) / 100;

          this.priceControl.setValue(
            this._numericPipe.transform(
              (unitPrice as number) - discountValue
            ) as any
          );
        }
      );
    //#endregion

    //#region Seeding values
    this.quantityControl.setValue(
      this._numericPipe.transform(this.product().quantity) as any
    );
    this.unitPriceControl.setValue(
      this._numericPipe.transform(this.product().unitPrice) as any
    );
    this.discountControl.setValue(
      this._numericPipe.transform(this.product().discount) as any
    );
    this.discountByControl.setValue(this.product().discountBy);
    this.comboControl.setValue(this.product().combo);
    this.noteControl.setValue(this.product().note || '');
    if (this.product().priceId && this.product().priceName) {
      this.priceTypeControl.setValue({
        value: this.product().priceId,
        text: this.product().priceName,
      } as IOption);
    }
    //#endregion

    //#region Submit data to product model
    combineLatest([
      this.formGroup.valueChanges.pipe(startWith(this.formGroup.value)),
      this._comboChange$,
    ])
      .pipe(takeUntil(this.destroy$))
      .subscribe(([form, comboChanges]) => {
        const data: Partial<InvoiceProduct> = {
          ...form,
          quantity: NumericPipe.parseNumeric(form.quantity || 0),
          unitPrice: NumericPipe.parseNumeric(form.unitPrice || 0),
          discount: NumericPipe.parseNumeric(form.discount || 0),
          discountBy: form.discountBy as '$' | '%',
          priceId: form.priceType?.value || undefined,
          priceName: form.priceType?.text || undefined,
          note: form.note || '',
          combo: form.combo || [],
        };

        this.updated.emit(data);
      });
    //#endregion
  }

  increaseQuantity(product: InvoiceProduct): void {
    let quantity = NumericPipe.parseNumeric(this.quantityControl.value || 0);
    this.quantityControl.setValue(
      this._numericPipe.transform(++quantity) as any
    );
  }

  decreaseQuantity(product: InvoiceProduct): void {
    let quantity = NumericPipe.parseNumeric(this.quantityControl.value || 0);
    quantity > 1
      ? this.quantityControl.setValue(
          this._numericPipe.transform(--quantity) as any
        )
      : null;
  }

  setPriceByType(option: IOption<Price> | null): void {
    if (option) {
      this.unitPriceControl.setValue(
        this._numericPipe.transform(option.ref!.price || 0) as any
      );
    } else {
      this.product().priceId = undefined;
      this.product().priceName = undefined;
    }
  }

  addComboProduct(product: InvoiceProduct): void {
    const combo = this.comboControl.value || [];
    combo.push({
      ...product,
      quantity: 1,
      discount: 0,
      discountBy: '$',
      note: '',
      priceId: product.prices[0]?.typeId || undefined,
      priceName: product.prices[0]?.typeName || undefined,
      unitPrice: product.prices[0]?.price || 0,
      combo: [],
    });
    this.comboControl.setValue(combo);
  }

  removeCombo(product: InvoiceProduct, index: number): void {
    const combo = this.comboControl.value || [];
    combo.splice(index, 1);
    this.comboControl.setValue(combo);
  }

  updateComboValue(value: Partial<InvoiceProduct>, index: number): void {
    const product = this.product().combo[index];
    product.quantity = value.quantity ?? product.quantity;
    product.discount = value.discount ?? product.discount;
    product.discountBy = value.discountBy || product.discountBy;
    product.unitPrice = value.unitPrice ?? product.unitPrice;
    product.note = value.note || product.note;
    product.priceId = value.priceId || product.priceId;
    product.priceName = value.priceName || product.priceName;
    this._comboChange$.next([value, index]);
  }

  protected focusVia(input: HTMLInputElement): void {
    setTimeout(() => input.focus());
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
