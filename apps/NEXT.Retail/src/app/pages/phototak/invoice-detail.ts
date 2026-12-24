import { Component, DestroyRef, inject, Input, OnInit, signal } from "@angular/core";
import { PhototakInvoiceService } from "../../services/phototak-invoice.service";
import { DColumn } from "@next.client/d-mat-kit";
import { DetailInvoice } from "../../models/phototak/invoice-detail";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { CommonModule } from "@angular/common";
import { MatIconModule } from "@angular/material/icon";

@Component({
    selector: 'invoice-detail',
    imports: [
        CommonModule,
        MatIconModule,
        
    ],
    template: `
        @if (detail(); as invoice) {
    <div class="px-6 py-5">

        <!-- Tiêu đề hóa đơn -->
        <p class="mb-4 text-base font-semibold text-[#003EBE]">
            {{ invoice.infor.invoiceCode || '-' }}
        </p>

        <div class="flex gap-10">

            <!-- Placeholder -->
            <div
                class="flex h-40 w-48 shrink-0 items-center justify-center
                    bg-[#F0F0F0]"
            >
                <mat-icon
                    class="!h-20 !w-20 !text-[80px] text-[#C8C8C8]"
                >
                    receipt_long
                </mat-icon>
            </div>

            <!-- Cột trái -->
            <div class="flex-1 divide-y divide-[#E5E5E5] text-sm">

                <div class="flex py-2.5">
                    <span i18n="@@photobooth.invoiceCode2" class="w-36 shrink-0 text-[var(--mat-sys-outline)]">Mã hóa đơn:</span>
                    <span class="font-medium text-[#003EBE]">
                        {{ invoice.infor.invoiceCode || '-' }}
                    </span>
                </div>

                <div class="flex py-2.5">
                    <span i18n="@@photobooth.branch2" class="w-36 shrink-0 text-[var(--mat-sys-outline)]">Chi nhánh:</span>
                    <span class="font-medium">
                        {{ invoice.infor.branchCode || '-' }}
                    </span>
                </div>

                <div class="flex py-2.5">
                    <span class="w-36 shrink-0 text-[var(--mat-sys-outline)]">
                        Booth:
                    </span>
                    <span class="font-medium">
                        {{ invoice.infor.boothName || '-' }}
                    </span>
                </div>

                <div class="flex py-2.5">
                    <span i18n="@@photobooth.voucherCode2" class="w-36 shrink-0 text-[var(--mat-sys-outline)]">Mã voucher:</span>
                    <span class="font-medium">
                        {{ invoice.payment.voucherCode ?? '-' }}
                    </span>
                </div>

            </div>

            <!-- Cột phải -->
            <div class="flex-1 divide-y divide-[#E5E5E5] text-sm">

                <div class="flex py-2.5">
                    <span i18n="@@photobooth.price2" class="w-32 shrink-0 text-[var(--mat-sys-outline)]">Giá:</span>
                    <span class="font-medium">
                        {{ invoice.payment.price | number }} đ
                    </span>
                </div>

                <div class="flex py-2.5">
                    <span i18n="@@photobooth.discount3" class="w-32 shrink-0 text-[var(--mat-sys-outline)]">Giảm giá:</span>
                    <span class="font-medium">
                        {{ invoice.payment.discountPercent ?? 0 }}%
                    </span>
                </div>

                <div class="flex py-2.5">
                    <span i18n="@@photobooth.total2" class="w-32 shrink-0 text-[var(--mat-sys-outline)]">Thành tiền:</span>
                    <span class="font-semibold text-[#003EBE]">
                        {{ invoice.payment.finalPrice | number }} đ
                    </span>
                </div>

                <div class="flex py-2.5">
                    <span i18n="@@photobooth.createdAt2" class="w-32 shrink-0 text-[var(--mat-sys-outline)]">Ngày tạo:</span>
                    <span class="font-medium">
                        {{ invoice.createAt || '-' }}
                    </span>
                </div>

            </div>

        </div>

    </div>
}
    `,
})
export class InvoiceDetail implements OnInit{
    @Input({ required: true }) invoiceId: number;
    // inject
    private readonly _service = inject(PhototakInvoiceService);
    private readonly _destroyRef = inject(DestroyRef);

    // object
    readonly detail = signal<DetailInvoice | null>(null);

    readonly columns: DColumn<DetailInvoice>[] = [
        { name: 'invoiceCode', header: $localize`:@@photobooth.invoiceCode:Mã hóa đơn`, dataAccessor: (row) => row.infor.invoiceCode },
        { name: 'branchCode', header: $localize`:@@photobooth.branchCode:Mã chi nhánh`, dataAccessor: (row) => row.infor.branchCode },
        { name: 'boothName', header: $localize`:@@photobooth.boothName:Tên booth`, dataAccessor: (row) => row.infor.boothName },
        { name: 'price', header: $localize`:@@photobooth.price:Giá`, dataAccessor: (row) => `${row.payment.price}` },
        { name: 'voucherCode', header: $localize`:@@photobooth.voucherCode:Mã voucher`, dataAccessor: (row) => row.payment.voucherCode ?? '-' },
        { name: 'discountPercent', header: $localize`:@@photobooth.discount2:Giảm giá`, dataAccessor: (row) => row.payment.discountPercent ? `${row.payment.discountPercent}%` : '-' },
        { name: 'finalPrice', header: $localize`:@@photobooth.total:Thành tiền`, dataAccessor: (row) => `${row.payment.finalPrice}` },
        { name: 'paymentMethod', header: $localize`:@@photobooth.paymentMethod:Phương thức TT`, dataAccessor: (row) => `${row.payment.paymentMethod}` },
        { name: 'createAt', header: $localize`:@@photobooth.createdAt:Ngày tạo`, dataAccessor: (row) => row.createAt },
    ];

    ngOnInit(): void {
        this._service.getDetailById(this.invoiceId)
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe({
                next: (result) => this.detail.set(result),
                error: (err) => console.error('Error loading invoice detail', err)
            });
    }

}