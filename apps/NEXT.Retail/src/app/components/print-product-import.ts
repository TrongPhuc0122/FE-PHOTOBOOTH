import { Component, computed, inject, input, signal } from '@angular/core';
import {
  BatchProduct,
  ProductImport,
} from '../models/transaction/product-import';
import { NumericPipe, SKIP_LOADING } from '@next/d-mat-component';
import { HttpContext } from '@angular/common/http';
import { CompanyService } from '../services/company.service';
import { AuthService } from '../services/auth.service';
import { DatePipe } from '@angular/common';

@Component({
  selector: 'print-product-import',
  imports: [NumericPipe, DatePipe],
  template: `
    <h5 class="text-center text-lg font-medium">{{ company()?.name }}</h5>

    <div class="*:text-center font-medium my-2">
      <!-- prettier-ignore -->
      <h3 class="text-xl uppercase" i18n="@@shared.label.productImport">Phiếu nhập hàng</h3>
      <p>{{ detail().code }}</p>
    </div>

    <div
      class="grid grid-cols-[1fr_200px] gap-2 text-sm mb-1 first:*:*:after:content-[':']"
    >
      <p>
        <strong i18n="@@shared.label.supplier">Nhà cung cấp</strong>
        {{ detail().supplier.name }}
      </p>

      <p>
        <strong i18n="@@shared.label.createdBy">Người tạo</strong>
        {{ detail().createdBy }}
      </p>

      <p>
        <strong i18n="@@shared.label.totalProductValue">Tổng tiền hàng</strong>
        {{ detail().amount | numeric }}
      </p>

      <p>
        <strong i18n="@@shared.label.createdTime">Thời gian tạo</strong>
        {{ detail().createdTime | date }}
      </p>

      <p>
        <strong i18n="@@shared.label.note">Ghi chú</strong>
        {{ detail().note }}
      </p>
    </div>

    <table class="w-full mb-1">
      <thead>
        <tr>
          <th>#</th>
          <th i18n="@@product.label.code">Mã hàng</th>
          <th i18n="@@product.label.name">Tên hàng</th>
          <th i18n="@@shared.label.quantity">Số lượng</th>
          <th i18n="@@shared.label.unitPrice">Đơn giá</th>
          <th i18n="@@shared.label.discount">Giảm giá</th>
          <th>VAT</th>
          <th i18n="@@productImport.label.productSubtotal">Thành tiền</th>
        </tr>
      </thead>
      <tbody>
        @for(batch of detail().products; track batch.productId; let i = $index)
        {
        <tr>
          <td>{{ i + 1 }}</td>
          <td>
            {{ batch.product.code }}
          </td>
          <td>
            {{ batch.product.name }}
          </td>
          <td class="text-center">{{ batch.quantity | numeric }}</td>
          <td>{{ batch.unitPrice | numeric }}</td>
          <td>{{ batch.discount | numeric }}</td>
          <td>{{ batch.vat | numeric }}</td>
          <td>
            {{
              (batch.unitPrice - batch.discount) * batch.quantity + batch.vat
                | numeric
            }}
          </td>
        </tr>
        }
      </tbody>
    </table>
    <div
      class="*:flex *:justify-between *:mb-1 font-medium text-sm first:*:*:after:content-[':']"
    >
      <div>
        <p i18n="@@shared.label.subtotal">Thành tiền</p>
        <p>{{ totalPrice() | numeric }}</p>
      </div>
      <div>
        <p i18n="@@shared.label.discount">Giảm giá</p>
        <p>{{ detail().discount.toFixed(2) || 0 | numeric }}</p>
      </div>
      <div>
        <p>VAT</p>
        <p>{{ detail().vat.toFixed(2) | numeric }}</p>
      </div>
      <div>
        <p i18n="@@shared.label.otherCost">Chi phí khác</p>
        <p>{{ detail().otherCost.toFixed(2) | numeric }}</p>
      </div>
      <div class="text-base">
        <p i18n="@@shared.label.payable">Cần trả</p>
        <p>
          {{
            (
              totalPrice() +
              (detail().discount || 0) +
              detail().vat +
              detail().otherCost
            ).toFixed(2) | numeric
          }}
        </p>
      </div>
    </div>
  `,
  styles: [
    `
      @media print {
        @page {
          margin: 5mm 5mm 5mm 5mm;
        }
      }

      th,
      td {
        @apply border border-black max-sm:text-sm sm:text-base;
      }

      td {
        @apply align-baseline;
      }
    `,
  ],
})
export class PrintProductImport {
  detail = input.required<ProductImport>();

  private readonly _authService = inject(AuthService);
  private readonly _companyService = inject(CompanyService);

  company = signal<{ id: string; name: string } | null>(null);

  totalPrice = computed(() =>
    NumericPipe.parseNumeric(
      (this.detail()?.products || [])
        .reduce(
          (total: number, product: BatchProduct) =>
            (total +=
              product.quantity * (product.unitPrice - product.discount) +
              product.vat),
          0
        )
        .toFixed(0)
    )
  );

  ngOnInit(): void {
    this._companyService
      .fetchById(
        this._authService.user()!.companyId!,
        new HttpContext().set(SKIP_LOADING, true)
      )
      .subscribe((response) => this.company.set(response));
  }
}
