import {
  Component,
  inject,
  signal,
} from '@angular/core';

import { InvoiceDetail, InvoiceProduct } from '../models/transaction/invoice';
import { ReturnInvoice } from '../models/transaction/return-invoice';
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
import { RouterModule } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { InvoiceService } from '../services/invoice.service';
import {
  emptyArrayValidator,
  minValidator,
  NumericPipe,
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
  selector: 'return-invoice-product-form',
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
          *dCellDef="'productCode'; let product"
          d-cell
          [tdClass]="productCellClass"
          class="text-[var(--mat-sys-primary)]"
          [routerLink]="['/product', 'list', product.productCode]"
          target="_blank"
          >{{ product.productCode }}
        </a>

        <span
          *dCellDef="'productName'; let product"
          d-cell
          class="min-w-40"
          [tdClass]="productCellClass"
        >
          {{ product.productName }}
        </span>

        <mat-form-field
          *dCellDef="'returnQuantity'; let product; let index = dataIndex"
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
            aria-describedby="Decrease product return quantity button"
          >
            <mat-icon>remove</mat-icon>
          </button>
          <input
            matInput
            numeric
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
          *dCellDef="'quantity'; let product"
          d-cell
          [tdClass]="productCellClass"
        >
          {{ product.quantity | numeric }}
        </ng-container>
        <!--#endregion-->
      </d-table>
      <mat-form-field class="w-full">
        <textarea
          matInput
          [formControl]="noteControl"
          i18n-placeholder="@@shared.label.note"
          placeholder="Ghi chú"
        ></textarea>
      </mat-form-field>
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
export class ReturnInvoiceProductForm {
  private _matDialogRef = inject(MatDialogRef);
  private _notification = inject(DNotification);
  private _service = inject(InvoiceService);
  private _numericPipe = new NumericPipe();

  readonly sourceValue: ReturnInvoice | null;

  readonly invoice: InvoiceDetail;

  get isEditing() {
    return !!this.sourceValue;
  }

  get title() {
    return this.isEditing
      ? $localize`:@@returnInvoice.title.update:Chỉnh sửa đơn hàng hoàn`
      : $localize`:@@returnInvoice.title.create:Tạo đơn hàng hoàn`;
  }

  columns = signal<
    DColumn<{
      productCode: string;
      productName: string;
      quantity: number;
      returnQuantity: number;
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
      header: $localize`:@@returnInvoice.label.returnQuantity:Số lượng hoàn`,
    },
    {
      name: 'quantity',
      header: $localize`:@@returnInvoice.label.quantity:Số lượng giao`,
    },
  ]);

  //#region Form Controls
  noteControl = new FormControl<string | null>(null);
  productArray = new FormArray<
    FormGroup<{
      productCode: FormControl<string>;
      productName: FormControl<string>;
      quantity: FormControl<number>;
      returnQuantity: FormControl<number>;
    }>
  >([], [emptyArrayValidator()]);
  formGroup = new FormGroup({
    note: this.noteControl,
    products: this.productArray,
  });
  //#endregion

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
    const { source, invoice } = inject(MAT_DIALOG_DATA) as {
      invoice: InvoiceDetail;
      source: ReturnInvoice | undefined;
    };

    this.sourceValue = source || null;

    this.invoice = invoice;

    if (source) this.noteControl.setValue(source.note || null);

    this.initializeProductArray(invoice, source);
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
      invoiceId: this.invoice.id,
      products: formValue.products.map((product) => ({
        ...product,
        quantity: NumericPipe.parseNumeric(product.quantity),
        returnQuantity: NumericPipe.parseNumeric(product.returnQuantity),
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
        $localize`:@@returnInvoice.message.invalidQuantity:Số lượng sản phẩm trả không hợp lệ!`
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
        $localize`:@@returnInvoice.message.invalidMaxQuantity:Số lượng sản phẩm trả vượt quá số lượng giao!`
      );
    }

    errorMessages.forEach((m) =>
      this._notification.toast({
        type: DNotificationType.Error,
        message: m,
      })
    );

    return valid;
  }

  private initializeProductArray(
    invoice: InvoiceDetail,
    source?: ReturnInvoice
  ) {
    const [combos, normals] = invoice.products.reduce(
      ([combos, normals], p: InvoiceProduct) => {
        (p as any).components?.length ? combos.push(p) : normals.push(p);
        return [combos, normals];
      },
      [[] as InvoiceProduct[], [] as InvoiceProduct[]]
    );
    for (let product of normals.concat(
      combos.flatMap((p) => (p as any).components)
    )) {
      this.productArray.push(
        new FormGroup({
          productCode: new FormControl(product.productCode, {
            nonNullable: true,
          }),
          productName: new FormControl(product.productName, {
            nonNullable: true,
          }),
          quantity: new FormControl(product.quantity, {
            nonNullable: true,
          }),
          returnQuantity: new FormControl(
            source?.products.find((p) => p.productCode === product.productCode)
              ?.returnQuantity || 0,
            { validators: [minValidator(0)], nonNullable: true }
          ),
        })
      );
    }
  }
}
