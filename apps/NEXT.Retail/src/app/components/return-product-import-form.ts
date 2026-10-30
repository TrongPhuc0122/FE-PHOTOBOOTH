import {
  Component,
  inject,
  signal,
} from '@angular/core';
import { ProductImportService } from '../services/product-import.service';
import { ProductImport } from '../models/transaction/product-import';
import { ReturnImport } from '../models/transaction/return-import';
import {
  FormArray,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
} from '@angular/forms';
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';
import { combineLatest, map, startWith } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { RouterModule } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  emptyArrayValidator,
  maxValidator,
  minValidator,
  NumericDirective,
  NumericPipe,
  ValidationMessages,
} from '@next/d-mat-component';
import { ENABLE_ALERT } from '@next.client/shared';
import { HttpContext } from '@angular/common/http';
import {
  ContextualValue,
  DCellContext,
  DColumn,
  DNotification,
  DNotificationType,
  DTableModule,
} from '@next.client/d-mat-kit';

@Component({
  selector: 'return-product-import-form',
  imports: [
    MatDialogModule,
    DTableModule,
    RouterModule,
    NumericPipe,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    ReactiveFormsModule,
    ValidationMessages,
    NumericDirective,
  ],
  template: `<h2
      mat-dialog-title
      class="!text-xl !font-medium !text-[var(--mat-sys-primary)]"
    >
      {{ title }}
    </h2>

    <mat-dialog-content>
      <d-table
        [columns]="columns()"
        [dataSource]="productArray.getRawValue()"
        class="max-h-[450px]"
      >
        <!--#region Cell Templates-->
        <ng-container
          *dCellDef="'position'; let index = dataIndex"
          d-cell
          [tdClass]="productCellClass"
        >
          {{ index + 1 }}
        </ng-container>

        <a
          *dCellDef="'productCode'; let batch"
          d-cell
          [tdClass]="productCellClass"
          class="text-[var(--mat-sys-primary)]"
          [routerLink]="['/product', 'list', batch.productCode]"
          target="_blank"
          >{{ batch.productCode }}
        </a>

        <span
          *dCellDef="'productName'; let batch"
          d-cell
          class="min-w-40"
          [tdClass]="productCellClass"
        >
          {{ batch.productName }}
        </span>

        <mat-form-field
          *dCellDef="'returnQuantity'; let batch; let index = dataIndex"
          d-cell
          [tdClass]="productCellClass"
          class="*:!px-0 max-w-36"
          aria-autocomplete="none"
        >
          <button
            (click)="updateQuantity(index, -1)"
            mat-icon-button
            matPrefix
            type="button"
            class="scale-[0.6]"
            aria-describedby="Decreaseproduct return quantity button"
          >
            <mat-icon>remove</mat-icon>
          </button>
          <input
            matInput
            d-numeric
            [formControl]="productArray.at(index).controls.returnQuantity"
            class="text-center"
          />
          <button
            (click)="updateQuantity(index, 1)"
            mat-icon-button
            matSuffix
            type="button"
            class="scale-[0.6]"
            aria-describedby="Increase product return quantity button"
          >
            <mat-icon>add</mat-icon>
          </button>
        </mat-form-field>

        <ng-container
          *dCellDef="'quantity'; let batch"
          d-cell
          [tdClass]="productCellClass"
        >
          {{ batch.quantity | numeric }}
        </ng-container>

        <mat-form-field
          *dCellDef="'returnPrice'; let batch; let index = dataIndex"
          d-cell
          [tdClass]="productCellClass"
          class="*:!px-1 max-w-20"
          aria-autocomplete="none"
        >
          <input
            matInput
            d-numeric
            [formControl]="$any(productArray.at(index).get('returnPrice'))"
          />
        </mat-form-field>

        <ng-container
          *dCellDef="'totalReturnedAmount'; let batch; let index = dataIndex"
          d-cell
          [tdClass]="productCellClass"
        >
          {{ getProductTotalPrice(index) | numeric }}
        </ng-container>
        <!--#endregion-->
      </d-table>

      <mat-form-field class="w-full mt-4">
        <mat-label i18n="@@shared.label.discount">Giảm giá</mat-label>
        <input matInput [formControl]="discountControl" d-numeric />
        <div matSuffix class="mr-4 mt-2">$</div>
        <mat-error
          d-validation-messages
          i18n-label="@@shared.label.discount"
          label="Giảm giá"
        ></mat-error>
      </mat-form-field>

      <mat-form-field class="w-full mb-4">
        <mat-label i18n="@@shared.label.note">Ghi chú</mat-label>
        <textarea matInput [formControl]="noteControl"></textarea>
      </mat-form-field>

      <section class="flex justify-between text-lg font-medium px-4">
        <h4 i18n="@@returnProductImport.label.totalAmount">
          Tổng giá trị trả hàng:
        </h4>
        <span class="text-[var(--mat-sys-primary)]">{{
          totalAmount() | numeric
        }}</span>
      </section>
    </mat-dialog-content>

    <mat-dialog-actions>
      <!--prettier-ignore-->
      <button mat-button mat-dialog-close i18n="@@shared.label.close">Đóng</button>

      <button mat-button cdkFocusInitial class="success" (click)="submit()">
        <mat-icon>save</mat-icon>
        <span i18n="@@button.submit">Lưu</span>
      </button>
    </mat-dialog-actions> `,
})
export class ReturnProductImportForm {
  private _matDialogRef = inject(MatDialogRef);
  private _notification = inject(DNotification);
  private _service = inject(ProductImportService);
  private _numericPipe = new NumericPipe();

  readonly sourceValue: ReturnImport | null;

  readonly productImport: ProductImport;

  get isEditing() {
    return !!this.sourceValue;
  }

  get title() {
    return this.isEditing
      ? $localize`:@@returnProductImport.title.update:Chỉnh sửa phiếu trả hàng nhập`
      : $localize`:@@returnProductImport.title.create:Tạo phiếu trả hàng nhập`;
  }

  columns = signal<
    DColumn<{
      productCode: string;
      productName: string;
      quantity: number;
      returnQuantity: number;
      returnPrice: number;
    }>[]
  >([
    { name: 'position', header: '#' },
    {
      name: 'productCode',
      header: $localize`:@@product.label.code:Mã hàng`,
    },
    {
      name: 'productName',
      header: $localize`:@@product.label.name:Tên hàng`,
    },
    {
      name: 'returnQuantity',
      header: $localize`:@@returnProductImport.label.returnQuantity:Số lượng trả`,
    },
    {
      name: 'quantity',
      header: $localize`:@@returnProductImport.label.quantity:Số lượng nhập`,
    },
    {
      name: 'returnPrice',
      header: $localize`:@@shared.label.unitPrice:Đơn giá`,
    },
    {
      name: 'totalReturnedAmount',
      header: $localize`:@@shared.label.total:Tổng cộng`,
    },
  ]);

  //#region Form Controls
  noteControl = new FormControl<string | null>(null);
  discountControl = new FormControl<string | number>(0, {
    validators: [minValidator(0)],
    nonNullable: true,
  });
  productArray = new FormArray<
    FormGroup<{
      batchCode: FormControl<string>;
      productCode: FormControl<string>;
      productName: FormControl<string>;
      quantity: FormControl<number>;
      returnQuantity: FormControl<number>;
      returnPrice: FormControl<number>;
    }>
  >([], [emptyArrayValidator()]);
  formGroup = new FormGroup({
    note: this.noteControl,
    discount: this.discountControl,
    products: this.productArray,
  });
  //#endregion

  totalAmount = toSignal(
    combineLatest([
      this.productArray.valueChanges.pipe(startWith([])),
      this.discountControl.valueChanges.pipe(startWith(0)),
    ]).pipe(
      map(([products, discount]) => {
        const returnAmount = products.reduce(
          (total, p) =>
            (total +=
              NumericPipe.parseNumeric(p.returnQuantity || 0) *
              NumericPipe.parseNumeric(p.returnPrice || 0)),
          0
        );

        return returnAmount - NumericPipe.parseNumeric(discount || 0);
      })
    ),
    { initialValue: 0 }
  );

  productCellClass = new ContextualValue((context: DCellContext<any>) => {
    const productControls = this.productArray.at(context.dataIndex)?.controls;

    const returnQuantity = NumericPipe.parseNumeric(
      productControls?.returnQuantity.value || 0
    );

    const quantity = NumericPipe.parseNumeric(
      productControls?.quantity.value || 0
    );

    return returnQuantity === quantity
      ? '!bg-emerald-600/10'
      : '!bg-orange-600/10';
  });

  constructor() {
    const { source, productImport } = inject(MAT_DIALOG_DATA) as {
      productImport: ProductImport;
      source: ReturnImport | undefined;
    };

    this.sourceValue = source || null;

    this.productImport = productImport;

    if (source) {
      this.noteControl.setValue(source.note || null);
      this.discountControl.setValue(
        this._numericPipe.transform(source.discount)
      );
    }

    this.initializeProductArray(productImport, source);
  }

  getProductTotalPrice(index: number): number {
    const productControls = this.productArray.at(index)?.controls;

    const returnQuantity = NumericPipe.parseNumeric(
      productControls?.returnQuantity.value || 0
    );

    const price = NumericPipe.parseNumeric(
      productControls?.returnPrice.value || 0
    );

    return returnQuantity * price;
  }

  updateQuantity(index: number, delta: number): void {
    const control = this.productArray.at(index).controls.returnQuantity;
    let value = NumericPipe.parseNumeric(control.value || 0);
    value = Math.max(1, value + delta);
    control.setValue(this._numericPipe.transform(value) as any);
  }

  submit(): void {
    if (!this.toastIfInvalid() || this.formGroup.invalid)
      return this.formGroup.markAllAsTouched();

    const formValue = this.formGroup.getRawValue();

    const requestBody = {
      ...formValue,
      importId: this.productImport.id,
      discount: NumericPipe.parseNumeric(this.formGroup.value.discount || 0),
      products: formValue.products.map((product) => ({
        ...product,
        quantity: NumericPipe.parseNumeric(product.quantity),
        returnQuantity: NumericPipe.parseNumeric(product.returnQuantity),
        returnPrice: NumericPipe.parseNumeric(product.returnPrice),
      })),
    };

    const context = new HttpContext().set(ENABLE_ALERT, true);

    const response$ = this.isEditing
      ? this._service.updateReturnProducts(
          this.sourceValue!.id,
          requestBody,
          context
        )
      : this._service.returnProducts(requestBody, context);

    response$.subscribe((response) => this._matDialogRef.close(response));
  }

  private toastIfInvalid(): boolean {
    let errorMessages: string[] = [];
    let valid = true;
    const formValue = this.formGroup.getRawValue();

    if (
      formValue.products?.some(
        (product) => NumericPipe.parseNumeric(product.returnQuantity) < 0
      )
    ) {
      valid = false;
      errorMessages.push(
        $localize`:@@returnProductImport.message.invalidReturnQuantity:Số lượng sản phẩm trả không hợp lệ!`
      );
    }

    if (
      formValue.products?.some(
        (product) =>
          NumericPipe.parseNumeric(product.returnQuantity) >
          NumericPipe.parseNumeric(product.quantity)
      )
    ) {
      valid = false;
      errorMessages.push(
        $localize`:@@returnProductImport.message.invalidMaxReturnQuantity:Số lượng sản phẩm trả vượt quá số lượng nhập!`
      );
    }

    if (
      formValue.products?.some(
        (product) => NumericPipe.parseNumeric(product.returnPrice) < 0
      )
    ) {
      valid = false;
      errorMessages.push(
        $localize`:@@returnProductImport.message.invalidReturnPrice:Đơn giá sản phẩm trả không hợp lệ!`
      );
    }

    if (this.totalAmount() < 0) {
      valid = false;
      errorMessages.push(
        $localize`:@@returnProductImport.message.invalidAmount:Tổng giá trị hàng trả không hợp lệ!`
      );
    }

    errorMessages.forEach((message) =>
      this._notification.toast({
        type: DNotificationType.Error,
        message: message,
      })
    );

    return valid;
  }

  private initializeProductArray(
    productImport: ProductImport,
    source?: ReturnImport
  ) {
    for (let batch of productImport.products) {
      this.productArray.push(
        new FormGroup({
          batchCode: new FormControl(batch.code!, { nonNullable: true }),
          productCode: new FormControl(batch.product.code!, {
            nonNullable: true,
          }),
          productName: new FormControl(batch.product.name, {
            nonNullable: true,
          }),
          quantity: new FormControl(batch.quantity, { nonNullable: true }),
          returnQuantity: new FormControl(
            source?.products.find((p) => p.batchCode === batch.code)
              ?.returnQuantity || 0,
            {
              validators: [minValidator(0), maxValidator(batch.quantity)],
              nonNullable: true,
            }
          ),
          returnPrice: new FormControl(
            source?.products.find((p) => p.batchCode === batch.code)
              ?.returnPrice || batch.unitPrice,
            { validators: [minValidator(0)], nonNullable: true }
          ),
        })
      );
    }
  }
}
