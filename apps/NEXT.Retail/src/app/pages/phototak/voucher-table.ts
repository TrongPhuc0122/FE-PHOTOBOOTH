import { AfterViewInit, Component, DestroyRef, inject, signal, viewChild, computed } from "@angular/core";
import { PhototakVoucherService } from "../../services/phototak-voucher";
import { MatDialog, MatDialogModule } from "@angular/material/dialog";
import { SelectOptions } from "../../utils/select-options";
import { MatPaginator, MatPaginatorModule, PageEvent } from "@angular/material/paginator";
import { TableColumnTogglerComponent, TableSearchBarComponent, usedStatus } from "@next.client/shared";
import { MatTableDataSource } from "@angular/material/table";
import { Voucher } from "../../models/phototak/voucher";
import { MatSort, MatSortModule, Sort } from "@angular/material/sort";
import { DColumn, DTableModule } from "@next.client/d-mat-kit";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { ParamKey } from "../../models/shared/param-key";
import { PhototakVoucherForm } from "../../components/phototak-voucher-form";
import { filter, take } from "rxjs";
import { SummaryStripComponent } from "../../components/summery";
import { CommonModule } from "@angular/common";
import { MatInputModule } from "@angular/material/input";
import { MatSelectModule } from "@angular/material/select";
import { MatIconModule } from "@angular/material/icon";
import { MatButtonModule } from "@angular/material/button";
import { MatFormFieldModule } from "@angular/material/form-field";
import { ReactiveFormsModule } from "@angular/forms";
import { SelectSearchComponent, ValidationMessages } from "@next/d-mat-component";
import { MatCheckboxModule } from "@angular/material/checkbox";
import { MatMenuModule } from "@angular/material/menu";
import { MatTabsModule } from "@angular/material/tabs";
import { VoucherInvoicesTab } from "./voucher-invoices-tab";
import { Router } from "@angular/router";

@Component({
    selector: 'voucher',
    imports: [
        CommonModule,
        DTableModule,
        MatDialogModule,
        MatButtonModule,
        MatCheckboxModule,
        MatFormFieldModule,
        MatIconModule,
        MatInputModule,
        MatPaginatorModule,
        MatMenuModule,
        MatTabsModule,
        MatSelectModule,
        MatSortModule,
        ReactiveFormsModule,
        SelectSearchComponent,
        SummaryStripComponent,
        TableColumnTogglerComponent,
        TableSearchBarComponent,
        ValidationMessages,
        VoucherInvoicesTab,
    ],
    template: `
        <section class="flex flex-col gap-2 mb-2">
            <div class="flex flex-wrap-reverse justify-end gap-2">
                <table-search-bar
                    placeholder="Tìm kiếm voucher..."
                    (search)="onSearchInput($event)"
                ></table-search-bar>

                <div class="flex gap-x-2 justify-end">
                    <div class="flex gap-x-2 justify-end">
                        <table-column-toggler
                            [columns]="_allColumns"
                            [toggledColumnsNames]="visibleColumnNamesArray()"
                            (toggled)="setDisplayedColumnsNames($event)"
                        ></table-column-toggler>

                        <button mat-flat-button (click)="openVoucherDialog()" aria-label="Add branch">
                            <mat-icon>add</mat-icon>
                            <span class="hidden sm:inline-block">Thêm voucher</span>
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
                [trackBy]="trackByVoucher"
            >
                <tr *matNoDataRow>
                    <td [attr.colspan]="column().length" class="text-center">
                        <p class="my-10 text-[var(--mat-sys-outline-variant)]">Không tìm thấy dữ liệu</p>
                    </td>
                </tr>

                <ng-container *dCellDef="'voucherCode'; let voucher">
                    {{ voucher.infor.voucherCode ?? '-' }}
                </ng-container>
                
                <ng-container *dCellDef="'discountPercent'; let voucher">
                    {{ voucher.infor.discountPercent ?? '-' }}%
                </ng-container>

                <ng-container *dCellDef="'purpose'; let voucher">
                    {{ voucher.purpose ?? '-' }}
                </ng-container>

                <ng-container *dCellDef="'beUsed'; let voucher">
                    <span
                        class="rounded-lg px-2 py-1 text-xs font-medium"
                        [ngClass]="{
                            'bg-green-50 text-green-700': (voucher.beUsed ?? beUsed.Expired) === beUsed.Active,
                            'bg-red-50 text-red-700': (voucher.beUsed ?? beUsed.Expired) === beUsed.Expired,
                            'bg-amber-50 text-amber-700': (voucher.beUsed ?? beUsed.Expired) === beUsed.UpComing
                        }"
                    >
                        {{ statusToText(voucher.beUsed ?? beUsed.Expired) }}
                    </span>
                </ng-container>

                <ng-container *dExpandableRowDef="let voucher">
                    <article class="m-3 border border-[var(--mat-sys-outline-variant)] rounded-xl overflow-hidden bg-[var(--mat-sys-surface-container-lowest)]">
                        <mat-tab-group mat-stretch-tabs="false" mat-align-tabs="start">
                            <mat-tab label="Thông tin voucher">
                                <div class="px-6 py-5">

                                    <!-- Tiêu đề voucher -->
                                    <p class="mb-4 text-base font-semibold text-[#003EBE]">
                                        {{ voucher.infor?.voucherCode ?? '-' }}
                                    </p>

                                    <div class="flex gap-10">

                                        <!-- Placeholder -->
                                        <div
                                            class="flex h-60 w-80 shrink-0 items-center justify-center
                                                bg-[#F0F0F0]"
                                        >
                                            <mat-icon
                                                class="!h-20 !w-20 !text-[80px] text-[#C8C8C8]"
                                            >
                                                confirmation_number
                                            </mat-icon>
                                        </div>

                                        <!-- Cột trái -->
                                        <div class="flex-1 divide-y divide-[#E5E5E5] text-sm">

                                            <div class="flex py-2.5">
                                                <span class="w-36 shrink-0 text-[var(--mat-sys-outline)]">
                                                    Mã voucher:
                                                </span>
                                                <span class="font-medium text-[#003EBE]">
                                                    {{ voucher.infor?.voucherCode ?? '-' }}
                                                </span>
                                            </div>

                                            <div class="flex py-2.5">
                                                <span class="w-36 shrink-0 text-[var(--mat-sys-outline)]">
                                                    Giảm giá:
                                                </span>
                                                <span class="font-medium">
                                                    {{ voucher.infor?.discountPercent ?? 0 }}%
                                                </span>
                                            </div>

                                            <div class="flex py-2.5">
                                                <span class="w-36 shrink-0 text-[var(--mat-sys-outline)]">
                                                    Mã chi nhánh:
                                                </span>
                                                <span
                                                    class="font-medium text-[#003EBE] cursor-pointer hover:underline"
                                                    (click)="$event.stopPropagation(); goToBranch(voucher.branchCode)"
                                                >
                                                    {{ voucher.branchCode ?? '-' }}
                                                </span>
                                            </div>

                                            <div class="flex py-2.5">
                                                <span class="w-36 shrink-0 text-[var(--mat-sys-outline)]">
                                                    Mục đích:
                                                </span>
                                                <span class="font-medium">
                                                    {{ voucher.purpose ?? '-' }}
                                                </span>
                                            </div>

                                        </div>

                                        <!-- Cột phải -->
                                        <div class="flex-1 divide-y divide-[#E5E5E5] text-sm">

                                            <div class="flex py-2.5">
                                                <span class="w-32 shrink-0 text-[var(--mat-sys-outline)]">
                                                    Ngày bắt đầu:
                                                </span>
                                                <span class="font-medium">
                                                    {{ voucher.startDate ?? '-' }}
                                                </span>
                                            </div>

                                            <div class="flex py-2.5">
                                                <span class="w-32 shrink-0 text-[var(--mat-sys-outline)]">
                                                    Ngày kết thúc:
                                                </span>
                                                <span class="font-medium">
                                                    {{ voucher.endDate ?? '-' }}
                                                </span>
                                            </div>

                                            <div class="flex py-2.5">
                                                <span class="w-32 shrink-0 text-[var(--mat-sys-outline)]">
                                                    Số lần sử dụng:
                                                </span>
                                                <span class="font-medium">
                                                    {{ voucher.usageCount ?? 0 }}
                                                    /
                                                    {{ voucher.usageLimit ?? '∞' }}
                                                </span>
                                            </div>

                                            <div class="flex py-2.5">
                                                <span class="w-32 shrink-0 text-[var(--mat-sys-outline)]">
                                                    Người tạo:
                                                </span>
                                                <span class="font-medium">
                                                    {{ voucher.creator ?? '-' }}
                                                </span>
                                            </div>

                                        </div>

                                    </div>

                                    <!-- Action -->
                                    <div class="mt-4 flex justify-end gap-4">

                                        <button
                                            mat-button
                                            class="!text-[#003EBE]"
                                            (click)="openVoucherDialog(voucher)"
                                        >
                                            <mat-icon>edit</mat-icon>
                                            Sửa
                                        </button>

                                        <button
                                            mat-button
                                            class="!text-red-600"
                                            (click)="deleteVoucher(voucher.infor.voucherId, $event)"
                                        >
                                            <mat-icon>delete</mat-icon>
                                            Xóa
                                        </button>

                                    </div>

                                </div>
                            </mat-tab>

                            <mat-tab label="Hóa đơn">
                                <voucher-invoices-tab
                                    [voucherId]="voucher.infor.voucherId"
                                ></voucher-invoices-tab>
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
    `,
})
export class VoucherTable implements AfterViewInit{
    //inject
    private readonly _voucherService = inject(PhototakVoucherService);
    private readonly _destroyRef = inject(DestroyRef);
    readonly _dialog = inject(MatDialog);
    readonly selectOptions = inject(SelectOptions);
    private readonly _matPaginator = viewChild.required(MatPaginator);
    private readonly _router = inject(Router);

    // object
    readonly beUsed = usedStatus;
    readonly expandedVoucherIds = signal<Set<number>>(new Set());
    dataSource = new MatTableDataSource<Voucher>([]);
    readonly trackByVoucher = (_: number, voucher: Voucher) => voucher.infor.voucherId;

    // page
    readonly totalCount = signal(0);
    readonly totalPages = signal(0);
    readonly pageIndex = signal(0);
    readonly hasNextPage = computed(() => this.pageIndex() < this.totalPages() - 1);
    readonly hasPreviousPage = computed(() => this.pageIndex() > 0);
    private readonly _matSort = viewChild.required(MatSort);
    readonly selectedStatus = signal<usedStatus | undefined>(undefined);

    readonly _allColumns: DColumn<Voucher>[] = [
        { name: 'voucherCode', header: 'Mã voucher', dataAccessor: (row) => row.infor.voucherCode },
        { name: 'discountPercent', header: 'Giảm giá', dataAccessor: (row) => `${row.infor.discountPercent}%` },
        { name: 'branchCode', header: 'Mã chi nhánh', dataAccessor: (row) => row.branchCode ?? '-' },
        { name: 'purpose', header: 'Mục đích', dataAccessor: (row) => row.purpose },
        { name: 'startDate', header: 'Ngày bắt đầu', dataAccessor: (row) => row.startDate },
        { name: 'endDate', header: 'Ngày kết thúc', dataAccessor: (row) => row.endDate ?? '-' },
        { name: 'usageLimit', header: 'Giới hạn sử dụng', dataAccessor: (row) => `${row.usageLimit ?? 0}`},
        { name: 'usageCount', header: 'Đã sử dụng', dataAccessor: (row) => `${row.usageCount ?? 0}` },
        { name: 'beUsed', header: 'Trạng thái', dataAccessor: (row) => this.statusToText(row.beUsed) },
        { name: 'creator', header: 'Người tạo', dataAccessor: (row) => row.creator },
    ];    

    private readonly _lockedColumnNames = new Set(['boothName', 'actions']);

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

        this.loadVouchers();
    }

    fetchBySort(event: Sort) : void{
        this._voucherService.fetchBySort(event.active, event.direction)
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe({
                next: (result) => {
                    this.dataSource.data = result.data;
                    this.totalCount.set(result.totalCount);
                    this.totalPages.set(result.totalPages);
                    this.pageIndex.set(result.index);
                },
                error: (err) => console.error('Error sorting branches', err),
            });
    }

    goToBranch(branchCode: string): void {
    console.log('goToBranch called with:', branchCode);
    if (!branchCode) return;
    this._router.navigate(['/branch'], {
        queryParams: { search: branchCode }
    });
}

    loadVouchers() : void {
        this._voucherService.fetch()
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
                error: (err) => console.error('Error loading voucher', err)
            })
    }

    selectStatusFilter(status: usedStatus | undefined) : void {
        this.selectedStatus.set(status);

        if(status === undefined){
            this._voucherService.clearParams(ParamKey.BeUsed)
        }
        else{
            this._voucherService.setParam(ParamKey.BeUsed, status);
        }
        this._voucherService.setParam(ParamKey.PageIndex, 0);
        this.loadVouchers();
    }

    onSearchInput(value: string) : void {
        this._voucherService.setParam(ParamKey.Search, value);
        this._voucherService.setParam(ParamKey.PageIndex, 0);
        this.loadVouchers();
    }

    fetchByPage(event: PageEvent) : void {
        this._voucherService.fetchByPage(event)
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe({
                next: (result) => {
                    this.dataSource.data = result.data;
                    this.totalCount.set(result.totalCount);
                    this.totalPages.set(result.totalPages);
                    this.pageIndex.set(result.index)
                },
                error: (err) => console.error('Error paging vouchers', err)
            });
    }

    deleteVoucher(id: number, event: Event) : void {
        event.stopPropagation();

        this._voucherService.deleteVoucher(id)
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe({
                next: () => this.loadVouchers(),
                error: (err) => console.error('Error deleting voucher', err)
            })
    }

    
    openVoucherDialog(source?: Voucher): void{
        this._dialog.open(PhototakVoucherForm, { data: source})
                    .afterClosed()
                    .pipe(take(1), filter(Boolean))
                    .subscribe(() => this.loadVouchers())
    }
    
    toggleExpand(voucherId: number) : void {
        this.expandedVoucherIds.update((current) => {
            const next = new Set(current);
            if(next.has(voucherId)){
                next.delete(voucherId);
            }
            else {
                next.add(voucherId);
            }
            return next;
        });
    }

    isExpanded(voucherId: number) : boolean{
        return this.expandedVoucherIds().has(voucherId);
    }

    // render
    statusToText(status: usedStatus): string {
        switch (status) {
            case usedStatus.UpComing:
                return 'Sắp diễn ra';
            case usedStatus.Active:
                return 'Đang hoạt động';
            case usedStatus.Expired:
                return 'Đã hết hạn';
            case usedStatus.NoVoucher:
                return 'Không có voucher';
            default:
                return '';
        }          
    }

    parseDate(value: string | null | undefined): Date | null {
        if (!value) return null;

        const [datePart, timePart] = value.split(' ');
        const [day, month, year] = datePart.split('/').map(Number);

        if (timePart) {
            const [hour, minute, second] = timePart.split(':').map(Number);
            return new Date(year, month - 1, day, hour, minute, second);
        }

        return new Date(year, month - 1, day);
    }                       
}