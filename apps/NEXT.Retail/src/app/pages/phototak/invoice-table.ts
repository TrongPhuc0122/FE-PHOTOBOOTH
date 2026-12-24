import { AfterViewInit, Component, computed, DestroyRef, inject, signal, viewChild } from "@angular/core";
import { PhototakInvoiceService } from "../../services/phototak-invoice.service";;
import { PaymentMethod, TableColumnTogglerComponent } from "@next.client/shared";
import { MatTableDataSource } from "@angular/material/table";
import { PhototakInvoice } from "../../models/phototak/invoice";
import { CommonModule } from "@angular/common";
import { DColumn, DTableModule } from "@next.client/d-mat-kit";
import { MatDialog, MatDialogModule } from "@angular/material/dialog";
import { MatInputModule } from "@angular/material/input";
import { MatSelectModule } from "@angular/material/select";
import { MatIconModule } from "@angular/material/icon";
import { MatPaginator, MatPaginatorModule, PageEvent } from "@angular/material/paginator";
import { MatSort, MatSortModule, Sort } from "@angular/material/sort";
import { MatButtonModule } from "@angular/material/button";
import { MatFormFieldModule } from "@angular/material/form-field";
import { ReactiveFormsModule } from "@angular/forms";
import { TableSearchBarComponent } from "@next.client/shared";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { ParamKey } from "../../models/shared/param-key";
import { MatTabsModule } from "@angular/material/tabs";
import { MatCheckboxModule } from "@angular/material/checkbox";
import { MatMenuModule } from "@angular/material/menu";
import { InvoiceDetail } from "./invoice-detail";
import { PhototakBoothService } from "../../services/phototak-booth.service";
import { PhototakBranchService } from "../../services/phototak-branch.service";
import { BranchOptionDto } from "../../models/company/phototak-branch";
import { BoothOptionsDto } from "../../models/phototak/booth";

@Component({
    selector: 'invoice',
    imports: [
        CommonModule,
        DTableModule,
        InvoiceDetail,
        MatDialogModule,
        MatButtonModule,
        MatCheckboxModule,
        MatFormFieldModule,
        MatIconModule,
        MatInputModule,
        MatPaginatorModule,
        MatMenuModule,
        MatSelectModule,
        MatSortModule,
        MatTabsModule,
        ReactiveFormsModule,
        TableColumnTogglerComponent,
        TableSearchBarComponent,
    ],
    template: `
        <section class="flex flex-col gap-2 mb-2">
            <div class="flex flex-wrap-reverse justify-end gap-2">
                <table-search-bar
                    i18n-placeholder="@@photobooth.searchInvoices" placeholder="Tìm kiếm hóa đơn..."
                    (search)="onSearchInput($event)"
                ></table-search-bar>
                
                <mat-form-field class="min-w-[180px]">
                    <mat-label i18n="@@photobooth.branch">Chi nhánh</mat-label>
                    <mat-select [value]="selectedBranchId()" (selectionChange)="onBranchChange($event.value)">
                        <mat-option i18n="@@photobooth.all" [value]="null">Tất cả</mat-option>
                        <mat-option *ngFor="let branch of branchOptions()" [value]="branch.branchCode">
                            {{ branch.branchName }}
                        </mat-option>
                    </mat-select>
                </mat-form-field>

                <mat-form-field class="min-w-[180px]">
                    <mat-label>Booth</mat-label>
                    <mat-select [value]="selectedBoothId()" (selectionChange)="onBoothChange($event.value)">
                        <mat-option i18n="@@photobooth.all" [value]="null">Tất cả</mat-option>
                        <mat-option *ngFor="let booth of boothOptions()" [value]="booth.boothId">
                            {{ booth.boothName }}
                        </mat-option>
                    </mat-select>
                </mat-form-field>

                <div class="flex gap-x-2 justify-end">
                    <div class="flex gap-x-2 justify-end">
                        <table-column-toggler
                            [columns]="_allColumns"
                            [toggledColumnsNames]="visibleColumnNamesArray()"
                            (toggled)="setDisplayedColumnsNames($event)"
                        ></table-column-toggler>

                        <button mat-flat-button aria-label="Export Excel">
                            <mat-icon>file_download</mat-icon>
                            <span i18n="@@photobooth.exportExcel" class="hidden sm:inline-block">Xuất Excel</span>
                        </button>
                    </div>

                </div>
            </div>
        </section>


        <section class="relative border-t border-b border-[var(--mat-sys-surface-container-high)]">
            <d-table
                matSort
                [columns]="column()"
                [dataSource]="dataSource"
                [trackBy]="trackByInvoice"
            >
                <tr *matNoDataRow>
                    <td [attr.colspan]="column().length" class="text-center">
                        <p i18n="@@photobooth.noDataFound" class="my-10 text-[var(--mat-sys-outline-variant)]">Không tìm thấy dữ liệu</p>
                    </td>
                </tr>

                <ng-template #sortArrows let-name>
                    <span class="sort-arrows" [class.sort-arrows--active]="sortActive() === name">
                        <mat-icon [class.is-on]="sortActive() === name && sortDirection() === 'asc'">arrow_drop_up</mat-icon>
                        <mat-icon [class.is-on]="sortActive() === name && sortDirection() === 'desc'">arrow_drop_down</mat-icon>
                    </span>
                </ng-template>

                <ng-container *dHeaderCellDef="'price'">
                    <ng-container i18n="@@photobooth.price">Giá</ng-container> <ng-container *ngTemplateOutlet="sortArrows; context: { $implicit: 'price' }"></ng-container>
                </ng-container>

                <ng-container *dHeaderCellDef="'finalPrice'">
                    <ng-container i18n="@@photobooth.total">Thành tiền</ng-container> <ng-container *ngTemplateOutlet="sortArrows; context: { $implicit: 'finalPrice' }"></ng-container>
                </ng-container>

                <ng-container *dHeaderCellDef="'createdAt'">
                    <ng-container i18n="@@photobooth.createdAt">Ngày tạo</ng-container> <ng-container *ngTemplateOutlet="sortArrows; context: { $implicit: 'createdAt' }"></ng-container>
                </ng-container>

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


                <ng-container *dExpandableRowDef="let invoice">
                    <article class="m-3 border border-[var(--mat-sys-outline-variant)] rounded-xl overflow-hidden bg-[var(--mat-sys-surface-container-lowest)]">
                        <mat-tab-group mat-stretch-tabs="false" mat-align-tabs="start">
                            <mat-tab i18n-label="@@photobooth.invoiceInformation" label="Thông tin hóa đơn">
                                <div class="px-6 py-5">

                                    <!-- Tiêu đề hóa đơn -->
                                    <p class="mb-4 text-base font-semibold text-[#003EBE]">
                                        {{ invoice.invoiceCode ?? '-' }}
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
                                                    {{ invoice.invoiceCode ?? '-' }}
                                                </span>
                                            </div>

                                            <div class="flex py-2.5">
                                                <span i18n="@@photobooth.voucherCode2" class="w-36 shrink-0 text-[var(--mat-sys-outline)]">Mã voucher:</span>
                                                <span class="font-medium">
                                                    {{ invoice.voucherCode ?? '-' }}
                                                </span>
                                            </div>

                                            <div class="flex py-2.5">
                                                <span i18n="@@photobooth.price2" class="w-36 shrink-0 text-[var(--mat-sys-outline)]">Giá:</span>
                                                <span class="font-medium">
                                                    {{ invoice.infor?.price | number }} đ
                                                </span>
                                            </div>

                                        </div>

                                        <!-- Cột phải -->
                                        <div class="flex-1 divide-y divide-[#E5E5E5] text-sm">

                                            <div class="flex py-2.5">
                                                <span i18n="@@photobooth.discount3" class="w-32 shrink-0 text-[var(--mat-sys-outline)]">Giảm giá:</span>
                                                <span class="font-medium">
                                                    {{ invoice.infor?.discountPercent ?? 0 }}%
                                                </span>
                                            </div>

                                            <div class="flex py-2.5">
                                                <span i18n="@@photobooth.total2" class="w-32 shrink-0 text-[var(--mat-sys-outline)]">Thành tiền:</span>
                                                <span class="font-semibold text-[#003EBE]">
                                                    {{ invoice.infor?.finalPrice | number }} đ
                                                </span>
                                            </div>

                                            <div class="flex py-2.5">
                                                <span i18n="@@photobooth.createdAt2" class="w-32 shrink-0 text-[var(--mat-sys-outline)]">Ngày tạo:</span>
                                                <span class="font-medium">
                                                    {{ invoice.createdAt ?? '-' }}
                                                </span>
                                            </div>

                                        </div>

                                    </div>

                                </div>
                            </mat-tab>

                            <mat-tab i18n-label="@@photobooth.details" label="Chi tiết">
                                <invoice-detail [invoiceId]="invoice.infor.invoiceId"></invoice-detail>
                            </mat-tab>
                        </mat-tab-group>
                    </article>
                </ng-container>
                
            </d-table>
        </section>

        <mat-paginator
            class="max-sm:mt-2"
            [pageSizeOptions]="[10, 25, 50, 100]"
            (page)="fetchByPage($event)"
        ></mat-paginator>
    `,
    styles: `
        :host {
            @apply p-2 !pt-1 sm:p-4;
        }

        /* Ẩn mũi tên mặc định của mat-sort-header, dùng cặp mũi tên riêng */
        :host ::ng-deep .mat-sort-header-arrow {
            display: none !important;
        }

        .sort-arrows {
            display: inline-flex;
            flex-direction: column;
            vertical-align: middle;
            margin-left: 4px;
            line-height: 0;
        }

        .sort-arrows mat-icon {
            width: 18px;
            height: 10px;
            font-size: 18px;
            line-height: 10px;
            overflow: visible;
            color: var(--mat-sys-outline-variant);
        }

        .sort-arrows mat-icon.is-on {
            color: var(--mat-sys-primary);
        }
    `,
})
export class PhototakInvoiceTable implements AfterViewInit{
    // inject 
    private readonly _invoiceService = inject(PhototakInvoiceService);
    private readonly _destroyRef = inject(DestroyRef);
    readonly _dialog = inject(MatDialog);
    private readonly _matPaginator = viewChild.required(MatPaginator);
    private readonly _boothService = inject(PhototakBoothService);
    private readonly _branchService = inject(PhototakBranchService);

    // object 
    readonly paymentMethod = PaymentMethod;
    dataSource = new MatTableDataSource<PhototakInvoice>([]);
    readonly trackByInvoice = (_: number, invoice: PhototakInvoice) => invoice.invoiceCode ?? '';
    branchOptions = signal<BranchOptionDto[]>([]);
    boothOptions = signal<BoothOptionsDto[]>([]);
    /** Lọc theo mã chi nhánh (/api/Branches/options không trả id). */
    selectedBranchId = signal<string | null>(null);
    selectedBoothId = signal<string | null>(null);

    // sort
    readonly sortActive = signal<string>('');
    readonly sortDirection = signal<'asc' | 'desc' | ''>('');

    // page
    readonly totalCount = signal(0);
    readonly totalPages = signal(0);
    readonly pageIndex = signal(0);
    readonly hasNextPage = computed(() => this.pageIndex() < this.totalPages() - 1);
    readonly hasPreviousPage = computed(() => this.pageIndex() > 0);
    private readonly _matSort = viewChild.required(MatSort);

    readonly _allColumns: DColumn<PhototakInvoice>[] = [
        { name: 'invoiceCode', header: $localize`:@@photobooth.invoiceCode:Mã hóa đơn`, dataAccessor: (row) => row.invoiceCode },
        { name: 'voucherCode', header: $localize`:@@photobooth.voucherCode:Mã voucher`, dataAccessor: (row) => row.voucherCode ?? '-' },
        { name: 'price', header: $localize`:@@photobooth.price:Giá`, dataAccessor: (row) => `${row.infor.price}` , sort: true},
        { name: 'discountPercent', header: $localize`:@@photobooth.discount2:Giảm giá`, dataAccessor: (row) => `${row.infor.discountPercent}%` },
        { name: 'finalPrice', header: $localize`:@@photobooth.total:Thành tiền`, dataAccessor: (row) => `${row.infor.finalPrice}`, sort: true },
        { name: 'createdAt', header: $localize`:@@photobooth.createdAt:Ngày tạo`, dataAccessor: (row) => row.createdAt, sort: true },
    ];

    private readonly _lockedColumnNames = new Set(['invoiceCode', 'actions']);

    readonly visibleColumnNames = signal<Set<string>>(
        new Set(this._allColumns.map((c) => c.name))
    );

    readonly visibleColumnNamesArray = computed(() => Array.from(this.visibleColumnNames()));

    readonly column = computed(() =>
        this._allColumns.filter((c) => this.visibleColumnNames().has(c.name))
    );

    toggleColumn(name: string): void {
        if (this._lockedColumnNames.has(name)) return;

        this.visibleColumnNames.update((current) => {
            const next = new Set(current);
            next.has(name) ? next.delete(name) : next.add(name);
            return next;
        });
    }

    setDisplayedColumnsNames(columnsNames: string[]): void {
        this.visibleColumnNames.set(new Set(columnsNames));
    }

    ngAfterViewInit(): void {
        this._matSort().sortChange
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((event) => this.fetchBySort(event));

        this.loadInvoices();
        this.loadBoothOptions();
        this.loadBranchOptions();
    }

    fetchBySort(event: Sort) : void{
        this.sortActive.set(event.direction ? event.active : '');
        this.sortDirection.set(event.direction);
        // Sắp xếp phía BE: sortBy = 'price' | 'finalPrice' | 'createdAt', sortDirection = 'asc' | 'desc'
        this._invoiceService.setParam(ParamKey.PageIndex, 0);
        this._invoiceService.fetchBySort(event.active, event.direction)
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe({
                next: (result) => {
                    this.dataSource.data = result.data;
                    this.totalCount.set(result.totalCount);
                    this.totalPages.set(result.totalPages);
                    this.pageIndex.set(result.index);

                    this._matPaginator().length = result.totalCount;
                    this._matPaginator().pageIndex = result.index;
                },
                error: (err) => console.error('Error sorting invoice', err),
            });
    }

    loadInvoices() : void {
        this._invoiceService.fetch()
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe({
                next: (result) => {
                    this.dataSource.data = result.data;
                    this.totalCount.set(result.totalCount);
                    this.totalPages.set(result.totalPages);
                    this.pageIndex.set(result.index);

                    this._matPaginator().length = result.totalCount;
                    this._matPaginator().pageIndex = result.index;
                    this._matPaginator().pageSize = result.pageSize;
                },
                error: (err) => console.error('Error loading invoice', err)
            })
    }

    loadBranchOptions(): void {
        // Dùng /options: fetch() có phân trang nên dropdown chỉ có 10 mục đầu
        this._branchService.fetchOptions()
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe({
                next: (options) => this.branchOptions.set(options ?? []),
                error: (err) => console.error('Error loading branch options', err),
            });
    }

    loadBoothOptions(): void {
        this._boothService.fetchOption()
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe({
                next: (options) => this.boothOptions.set(options ?? []),
                error: (err) => console.error('Error loading booth options', err),
            });
    }

    onSearchInput(value: string) : void {
        this._invoiceService.setParam(ParamKey.Search, value);
        this._invoiceService.setParam(ParamKey.PageIndex, 0);
        this.loadInvoices();
    }

    fetchByPage(event: PageEvent) : void {
        this._invoiceService.fetchByPage(event)
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe({
                next: (result) => {
                    this.dataSource.data = result.data;
                    this.totalCount.set(result.totalCount);
                    this.totalPages.set(result.totalPages);
                    this.pageIndex.set(result.index)
                },
                error: (err) => console.error('Error paging invoices', err)
            });
    }

    onBranchChange(branchCode: string | null): void {
        this.selectedBranchId.set(branchCode);
        this._invoiceService.clearParams(ParamKey.Branch);
        if (branchCode != null) {
            this._invoiceService.setParam(ParamKey.BranchCode, branchCode);
        } else {
            this._invoiceService.clearParams(ParamKey.BranchCode);
        }
        this._invoiceService.setParam(ParamKey.PageIndex, 0);
        this.loadInvoices();
    }

    onBoothChange(boothId: string | null): void {
        this.selectedBoothId.set(boothId);
        if (boothId != null) {
            this._invoiceService.setParam(ParamKey.Booth, boothId);
        } else {
            this._invoiceService.clearParams(ParamKey.Booth);
        }
        this._invoiceService.setParam(ParamKey.PageIndex, 0);
        this.loadInvoices();
    }

}