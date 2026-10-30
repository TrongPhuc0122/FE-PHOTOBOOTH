import { Component, computed, inject, input, signal } from '@angular/core';
import {
  InvoiceDetail,
  InvoiceProduct,
} from '../models/transaction/invoice';
import { CompanyService } from '../services/company.service';
import { AuthService } from '../services/auth.service';
import { NumericPipe, SKIP_LOADING } from '@next/d-mat-component';
import { HttpContext } from '@angular/common/http';
import { DatePipe } from '@angular/common';

@Component({
  selector: 'print-invoice',
  imports: [DatePipe, NumericPipe],
  template: `
    <div class="*:text-center">
      <h5 class="text-lg font-medium">{{ company()?.name }}</h5>
      @if (address()) {
      <p class="text-sm">
        <span i18n="@@shared.label.address" class="after:content-[':']"
          >Địa chỉ</span
        >{{ address() }}
      </p>
      }
    </div>

    <div class="*:text-center font-medium my-2">
      <h3 class="text-xl uppercase" i18n="@@shared.label.invoice">Hóa đơn</h3>
      <p>{{ detail().code }}</p>
    </div>

    <div
      class="grid grid-cols-[1fr_180px] gap-2 text-sm mb-1 first:*:*:after:content-[':']"
    >
      <p>
        <strong i18n="@@shared.label.customer">Khách hàng</strong>
        {{ detail().customer?.name }}
      </p>

      @if (detail().billOfLading) {
      <p>
        <strong i18n="@@shared.label.phoneNumber">Điện thoại</strong>
        {{
          detail().billOfLading?.toPhoneNumber || detail().customer?.phoneNumber
        }}
      </p>

      <p>
        <strong i18n="@@shared.label.address">Địa chỉ</strong>
        {{ detail().billOfLading?.toAddress || detail().customer?.address }}
      </p>

      <p>
        <strong i18n="@@shared.label.pay">Thanh toán</strong>
        {{ detail().billOfLading?.codFee | numeric }}
      </p>

      <p>
        <strong i18n="@@invoice.label.deliveryAddress"
          >Địa chỉ lấy hàng</strong
        >
        {{ detail().billOfLading?.fromAddress || address() }}
      </p>
      }

      <p>
        <strong i18n="@@shared.label.createdBy">Người tạo</strong>
        {{ detail().createdBy }}
      </p>

      <p>
        <strong i18n="@@shared.label.createdTime">Thời gian tạo</strong>
        {{ detail().createdTime | date }}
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
          <th i18n="@@shared.label.subtotal">Thành tiền</th>
        </tr>
      </thead>
      <tbody>
        @for(product of detail().products; track product.id; let i = $index) {
        <tr>
          <td>{{ i + 1 }}</td>
          <td>
            {{ product.productCode }}
          </td>
          <td>
            {{ product.productName }}
          </td>
          <td class="text-center">{{ product.quantity | numeric }}</td>
          <td>{{ product.unitPrice | numeric }}</td>
          <td>{{ product.discount | numeric }}</td>
          <td>
            {{
              (product.unitPrice - product.discount) * product.quantity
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
        <p>{{ detail().discount.toFixed(2) | numeric }}</p>
      </div>
      @if (detail().shippingFeeDiff) {
      <div>
        <p i18n="@@invoice.label.shippingFeeDiff">Thu lệch vận chuyển</p>
        <p>{{ detail().shippingFeeDiff!.toFixed(2) | numeric }}</p>
      </div>
      }
      <div class="text-base">
        <p i18n="@@shared.label.payable">Cần trả</p>
        <p>
          {{
            (
              totalPrice() +
              (detail().shippingFeeDiff || 0) -
              detail().discount
            ).toFixed(2) | numeric
          }}đ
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
export class PrintInvoice {
  detail = input.required<InvoiceDetail>();

  private readonly _companyService = inject(CompanyService);
  private readonly _authService = inject(AuthService);

  currentBranch = computed(() => this._authService.user()?.branch);
  user = this._authService.user;
  company = signal<{ id: string; name: string } | null>(null);

  address = computed(
    () =>
      this.detail().billOfLading?.fromAddress || this.currentBranch()?.address
  );

  totalPrice = computed(() =>
    NumericPipe.parseNumeric(
      (this.detail()?.products || [])
        .reduce(
          (total: number, product: InvoiceProduct) =>
            (total +=
              product.quantity * (product.unitPrice - product.discount)),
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
