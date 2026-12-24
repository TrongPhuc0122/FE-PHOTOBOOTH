import { CommonModule } from "@angular/common";
import { AfterViewInit, Component, DestroyRef, inject, Input, signal, viewChild } from "@angular/core";
import { MatPaginator, MatPaginatorModule, PageEvent } from "@angular/material/paginator";
import { MatSort, MatSortModule, Sort } from "@angular/material/sort";
import { DColumn, DTableModule } from "@next.client/d-mat-kit";
import { PhototakInvoiceService } from "../../services/phototak-invoice.service";
import { MatTableDataSource } from "@angular/material/table";
import { PhototakInvoice } from "../../models/phototak/invoice";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";

@Component({
    selector: 'voucher-invoices-tab',
    imports: [
        CommonModule,
        DTableModule,
        MatPaginatorModule,
        MatSortModule
    ],
    template: `
        <d-table
                matSort
                [columns]="columns"
                [dataSource]="dataSource"
            >
                <tr *matNoDataRow>
                    <td [attr.colspan]="columns.length" class="text-center">
                        <p i18n="@@photobooth.noDataFound" class="my-10 text-[var(--mat-sys-outline-variant)]">Không tìm thấy dữ liệu</p>
                    </td>
                </tr>

                    <ng-container *dCellDef="'invoiceCode'; let invoice">
                        {{ invoice.invoiceCode }}
                    </ng-container>

                    <ng-container *dCellDef="'vouchereCode'; let invoice">
                        {{ invoice.voucherCode ?? '_' }}
                    </ng-container>

                    <ng-container *dCellDef="'price'; let invoice">
                        {{ invoice.infor.price | currency : 'VND' : 'symbol' : '1.0-0' }}
                    </ng-container>

                    <ng-container *dCellDef="'discountPercent'; let invoice">
                        {{ invoice.infor.discountPercent }}%
                    </ng-container>

                    <ng-container *dCellDef="'finalPrice'; let invoice">
                        {{ invoice.infor.finalPrice | currency : 'VND' : 'symbol' : '1.0-0' }}
                    </ng-container>

                    <ng-container *dCellDef="'createdAt'; let invoice">
                        {{ invoice.createdAt }}
                    </ng-container>

            </d-table>

            <mat-paginator
                [pageSizeOptions]="[10, 25, 50]"
                (page)="fetchByPage($event)"
            ></mat-paginator>
    `,
})
export class VoucherInvoicesTab implements AfterViewInit{
    @Input({ required: true}) voucherId: number;
    // inject 
    private readonly _service = inject(PhototakInvoiceService);
    private readonly _destroyRef = inject(DestroyRef);
    private readonly _matSort = viewChild.required(MatSort);
    private readonly _matPaginator = viewChild.required(MatPaginator);

    // object
    dataSource = new MatTableDataSource<PhototakInvoice>([]);
    readonly totalCount = signal(0);
    readonly pageIndex = signal(0);
    private _currentSortBy?: string;
    private _currentSortDirection?: string;

    readonly columns: DColumn<PhototakInvoice>[] = [
        { name: 'invoiceCode', header: $localize`:@@photobooth.invoiceCode:Mã hóa đơn`, dataAccessor: (row) => row.invoiceCode },
        { name: 'voucherCode', header: $localize`:@@photobooth.voucherCode:Mã voucher`, dataAccessor: (row) => row.voucherCode ?? '-' },
        { name: 'price', header: $localize`:@@photobooth.price:Giá`, dataAccessor: (row) => `${row.infor.price}` },
        { name: 'discountPercent', header: $localize`:@@photobooth.discount2:Giảm giá`, dataAccessor: (row) => `${row.infor.discountPercent}%` },
        { name: 'finalPrice', header: $localize`:@@photobooth.total:Thành tiền`, dataAccessor: (row) => `${row.infor.finalPrice}` },
        { name: 'createdAt', header: $localize`:@@photobooth.createdAt:Ngày tạo`, dataAccessor: (row) => row.createdAt },
    ];

    ngAfterViewInit(): void {
        this._matSort().sortChange
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((event) => this.fetchBySort(event));
        this.loadInvoices();
    }

    loadInvoices(index: number = 0, pageSize: number = 10): void {
        this._service.getByVoucher(this.voucherId, {
            index,
            pageSize,
            sortBy: this._currentSortBy,
            sortDirection: this._currentSortDirection,
        })
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe({
                next: (result) => {
                    this.dataSource.data = result.data;
                    this.totalCount.set(result.totalCount);
                    this.pageIndex.set(result.index);

                    this._matPaginator().length = result.totalCount;
                    this._matPaginator().pageIndex = result.index;
                    this._matPaginator().pageSize = result.pageSize;
                },
                error: (err) => console.error('Error loading invoices', err),
            });
    }

    fetchByPage(event: PageEvent): void {
        this.loadInvoices(event.pageIndex, event.pageSize);
    }

    fetchBySort(event: Sort): void {
        this._currentSortBy = event.direction ? event.active : undefined;
        this._currentSortDirection = event.direction || undefined;
        this.loadInvoices(0, this._matPaginator().pageSize);
    }
}