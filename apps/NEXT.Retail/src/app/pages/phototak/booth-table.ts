import { AfterViewInit, Component, computed, DestroyRef, inject, signal, viewChild } from "@angular/core";
import { PhototakBoothService } from "../../services/phototak-booth.service";
import { Status, TableColumnTogglerComponent, TableSearchBarComponent } from "@next.client/shared";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { MatTableDataSource } from "@angular/material/table";
import { Booth, BoothError } from "../../models/phototak/booth";
import { MatSort, MatSortModule, Sort } from "@angular/material/sort";
import { ParamKey } from "../../models/shared/param-key";
import { MatPaginator, MatPaginatorModule, PageEvent } from "@angular/material/paginator";
import { MatDialog } from "@angular/material/dialog";
import { PhototakBoothForm } from "../../components/phototak-booth-form";
import { filter, take } from "rxjs";
import { SummaryStripComponent } from "../../components/summery";
import { CommonModule } from "@angular/common";
import { DColumn, DTableModule } from "@next.client/d-mat-kit";
import { MatIconModule } from "@angular/material/icon";
import { MatButtonModule } from "@angular/material/button";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ValidationMessages, SelectSearchComponent } from '@next/d-mat-component';
import { SelectOptions } from "../../utils/select-options";
import { MatSelectModule } from "@angular/material/select";
import { MatCheckboxModule } from "@angular/material/checkbox";
import { MatMenuModule } from "@angular/material/menu";
import { MatTabsModule } from "@angular/material/tabs";
import { BoothErrorTab } from "./booth-error-tab";
import { BoothInvoicesTab } from "./booth-invoices";
import { BoothSettingTab } from "./booth-setting-tab";
import { BoothSettingHistoryTab } from "./booth-setting-history-tab";

@Component({
    selector: 'booth',
    imports: [
        BoothErrorTab,
        BoothInvoicesTab,
        BoothSettingTab,
        BoothSettingHistoryTab,
        TableSearchBarComponent,
        SummaryStripComponent,
        CommonModule,
        DTableModule,
        MatCheckboxModule,
        MatDialogModule,
        MatInputModule,
        MatPaginatorModule,
        MatMenuModule,
        MatSortModule,
        MatSelectModule,
        MatIconModule,
        MatButtonModule,
        MatFormFieldModule,
        MatInputModule,
        MatTabsModule,
        ReactiveFormsModule,
        SelectSearchComponent,
        TableColumnTogglerComponent,
        ValidationMessages,
        FormsModule,
    ],
    template: `
        <section class="flex flex-col gap-2 mb-2">
            <div class="flex flex-wrap-reverse justify-end gap-2">
                <table-search-bar
                    placeholder="Tìm kiếm booth..."
                    (search)="onSearchInput($event)"
                ></table-search-bar>

                <div class="flex gap-x-2 justify-end">
                    <div class="flex gap-x-2 justify-end">
                        <table-column-toggler
                            [columns]="_allColumns"
                            [toggledColumnsNames]="visibleColumnNamesArray()"
                            (toggled)="setDisplayedColumnsNames($event)"
                        ></table-column-toggler>

                        <button mat-flat-button (click)="openBoothDialog()" aria-label="Add branch">
                            <mat-icon>add</mat-icon>
                            <span class="hidden sm:inline-block">Thêm booth</span>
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
                [trackBy]="trackByBooth"
            >
                <tr *matNoDataRow>
                    <td [attr.colspan]="column().length" class="text-center">
                        <p class="my-10 text-[var(--mat-sys-outline-variant)]">Không tìm thấy dữ liệu</p>
                    </td>
                </tr>

                <ng-container *dCellDef="'boothName'; let booth">
                    {{ booth.infor.boothName ?? '-' }}
                </ng-container>

                <ng-container *dCellDef="'branchName'; let booth">
                    {{ booth.branchName ?? '-' }}
                </ng-container>

                <ng-container *dCellDef="'branchCode'; let booth">
                    {{ booth.branchCode ?? '-' }}
                </ng-container>

                <ng-container *dCellDef="'boothIp'; let booth">
                    {{ booth.boothIp ?? '-' }}
                </ng-container>

                <ng-container *dCellDef="'monthlyRevenue'; let booth">
                    {{ (booth.monthlyRevenue ?? 0) | currency : 'VND' : 'symbol' : '1.0-0' }}
                </ng-container>

                <ng-container *dCellDef="'status'; let booth">
                    <span
                        class="rounded-lg px-2 py-1 text-xs font-medium"
                        [ngClass]="{
                            'bg-green-50 text-green-700': (booth.status ?? Status.OFFLINE) === Status.ONLINE,
                            'bg-red-50 text-red-700': (booth.status ?? Status.OFFLINE) === Status.ERROR,
                            'bg-amber-50 text-amber-700': (booth.status ?? Status.OFFLINE) === Status.OFFLINE
                        }"
                    >
                        {{ statusToText(booth.status ?? Status.OFFLINE) }}
                    </span>
                </ng-container>

                <ng-container *dHeaderCellDef="'status'">
                    <div class="flex items-center gap-1">
                        <span>Trạng thái</span>
                        <button
                            mat-icon-button
                            class="!h-6 !w-6 !min-w-0 !p-0 !leading-6 flex items-center justify-center"
                            [matMenuTriggerFor]="statusMenu"
                            (click)="$event.stopPropagation()"
                            aria-label="Lọc trạng thái"
                        >
                            <mat-icon
                                class="!text-base"
                                [class.text-[var(--mat-sys-primary)]]="selectedStatus() !== undefined"
                            >
                                filter_list
                            </mat-icon>
                        </button>
                        <mat-menu #statusMenu="matMenu">
                            <button mat-menu-item (click)="selectStatusFilter(undefined)">Tất cả</button>
                            <button mat-menu-item (click)="selectStatusFilter(Status.ONLINE)">Hoạt động</button>
                            <button mat-menu-item (click)="selectStatusFilter(Status.OFFLINE)">Tạm ngưng</button>
                            <button mat-menu-item (click)="selectStatusFilter(Status.ERROR)">Lỗi</button>
                        </mat-menu>
                    </div>
                </ng-container>

                <ng-container *dExpandableRowDef="let booth">
                    <article class="m-3 border border-[var(--mat-sys-outline-variant)] rounded-xl overflow-hidden bg-[var(--mat-sys-surface-container-lowest)]">
                        <mat-tab-group mat-stretch-tabs="false" mat-align-tabs="start">
                            <mat-tab label="Thông tin booth">
                                <div class="px-6 py-5">
                                    <p class="mb-4 text-base font-semibold text-[#003EBE]">
                                        {{ booth.infor?.boothName ?? '-' }}
                                    </p>

                                    <div class="flex gap-10">

                                    <!-- Ảnh -->
                                    <div
                                        class="flex h-48 w-52 shrink-0 items-center justify-center
                                            bg-[#F0F0F0]"
                                    >
                                        <mat-icon
                                            class="!h-12 !w-12 !text-[48px] text-[#C8C8C8]"
                                        >
                                            image
                                        </mat-icon>
                                    </div>

                                    <!-- Cột trái -->
                                    <div class="flex-1 divide-y divide-[#E5E5E5] text-sm">

                                        <div class="flex py-2.5">
                                            <span class="w-36 shrink-0 text-[var(--mat-sys-outline)]">
                                                Địa chỉ IP:
                                            </span>
                                            <span class="font-medium">
                                                {{ booth.boothIp ?? '-' }}
                                            </span>
                                        </div>

                                        <div class="flex py-2.5">
                                            <span class="w-36 shrink-0 text-[var(--mat-sys-outline)]">
                                                Chi nhánh:
                                            </span>
                                            <span class="font-medium">
                                                {{ booth.branchName ?? '-' }}
                                            </span>
                                        </div>

                                        <div class="flex py-2.5">
                                            <span class="w-36 shrink-0 text-[var(--mat-sys-outline)]">
                                                Mã chi nhánh:
                                            </span>
                                            <span class="font-medium">
                                                {{ booth.branchCode ?? '-' }}
                                            </span>
                                        </div>

                                    </div>

                                    <!-- Cột phải -->
                                    <div class="flex-1 divide-y divide-[#E5E5E5] text-sm">

                                        <div class="flex py-2.5 items-center">
                                            <span class="w-32 shrink-0 text-[var(--mat-sys-outline)]">
                                                Giấy:
                                            </span>
                                            <span class="font-medium">
                                                {{ booth.paperCount ?? 0 }} / {{ booth.paperMax ?? 0 }}
                                            </span>
                                            <button
                                                mat-icon-button
                                                class="!h-6 !w-6 !min-w-0 !p-0 !leading-6 ml-1"
                                                [matMenuTriggerFor]="storageMenu"
                                                (click)="openStorageEditor(booth)"
                                                aria-label="Chỉnh sửa sức chứa"
                                            >
                                                <mat-icon class="!text-base">edit</mat-icon>
                                            </button>
                                        </div>

                                        <div class="flex py-2.5 items-center">
                                            <span class="w-32 shrink-0 text-[var(--mat-sys-outline)]">
                                                Mực:
                                            </span>
                                            <span class="font-medium">
                                                {{ booth.ribbonCount ?? 0 }} / {{ booth.ribbonMax ?? 0 }}
                                            </span>
                                        </div>

                                        <mat-menu #storageMenu="matMenu">
                                            <div class="flex flex-col gap-2 p-3 w-56" (click)="$event.stopPropagation()">
                                                <mat-form-field appearance="outline">
                                                    <mat-label>Giấy tối đa</mat-label>
                                                    <input matInput type="number" [(ngModel)]="paperMaxInput">
                                                </mat-form-field>

                                                <mat-form-field appearance="outline">
                                                    <mat-label>Mực tối đa</mat-label>
                                                    <input matInput type="number" [(ngModel)]="ribbonMaxInput">
                                                </mat-form-field>

                                                <button mat-flat-button (click)="confirmStorage(booth.infor.boothId)">
                                                    Lưu
                                                </button>
                                            </div>
                                        </mat-menu>

                                    </div>

                                </div>
                                    <!-- Action -->
                                    <div class="mt-4 flex justify-end gap-4">

                                        <button
                                            mat-button
                                            class="!text-[#003EBE]"
                                            (click)="openBoothDialog(booth)"
                                        >
                                            <mat-icon>edit</mat-icon>
                                            Sửa
                                        </button>

                                        <button
                                            mat-button
                                            class="!text-red-600"
                                            (click)="deleteBooth(booth.infor.boothId, $event)"
                                        >
                                            <mat-icon>delete</mat-icon>
                                            Xóa
                                        </button>

                                    </div>

                                </div>
                            </mat-tab>

                            <mat-tab label="Lịch sử lỗi">
                                <booth-error-tab
                                    [boothId]="booth.infor.boothId"
                                    ></booth-error-tab>
                            </mat-tab>
                            <mat-tab label="Đơn hàng">
                                <booth-invoices-tab
                                    [boothId]="booth.infor.boothId"
                                ></booth-invoices-tab>
                            </mat-tab>
                            <mat-tab label="Cấu hình">
                                <ng-template matTabContent>
                                    <booth-setting-tab
                                        [boothId]="booth.infor.boothId"
                                    ></booth-setting-tab>
                                </ng-template>
                            </mat-tab>
                            <mat-tab label="Lịch sử cấu hình">
                                <ng-template matTabContent>
                                    <booth-setting-history-tab
                                        [boothId]="booth.infor.boothId"
                                    ></booth-setting-history-tab>
                                </ng-template>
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
export class BoothTable implements AfterViewInit{
    // inject
    private readonly _boothService = inject(PhototakBoothService);
    private readonly _destroyRef = inject(DestroyRef);
    readonly _dialog = inject(MatDialog);
    readonly selectOption = inject(SelectOptions);
    private readonly _matPaginator = viewChild.required(MatPaginator);
    
    // object
    readonly Status = Status;
    dataSource = new MatTableDataSource<Booth>([]);
    readonly trackByBooth = (_: number, booth: Booth) => booth.infor.boothId ?? '';
    readonly paperMax = signal(0);
    readonly ribbonMax = signal(0);
    readonly paperMaxInput = signal<number | null>(null);
    readonly ribbonMaxInput = signal<number | null>(null);

    // page
    readonly totalCount = signal(0);
    readonly totalPages = signal(0);
    readonly pageIndex = signal(0);
    readonly hasNextPage = computed(() => this.pageIndex() < this.totalPages() - 1);
    readonly hasPreviousPage = computed(() => this.pageIndex() > 0);
    private readonly _matSort = viewChild.required(MatSort);
    readonly selectedStatus = signal<Status | undefined>(undefined);

    readonly _allColumns: DColumn<Booth>[] = [
        { name: 'boothName', header: 'Tên booth', dataAccessor: (row) => row.infor.boothName },
        { name: 'boothIp', header: 'Địa chỉ IP', dataAccessor: (row) => row.boothIp },
        { name: 'branchName', header: 'Chi nhánh', dataAccessor: (row) => row.branchName },
        { name: 'branchCode', header: 'Mã CN', dataAccessor: (row) => row.branchCode },
        { name: 'creator', header: 'Người tạo', dataAccessor: (row) => row.creator ?? '-' },
        { name: 'paperCount', header: 'Giấy', dataAccessor: (row) => `${row.paperCount}/${row.paperMax}` },
        { name: 'ribbonCount', header: 'Mực', dataAccessor: (row) => `${row.ribbonCount}/${row.ribbonMax}` },
        { name: 'monthlyRevenue', header: 'Doanh thu tháng', dataAccessor: (row) => `${row.monthlyRevenue ?? 0}` },
        { name: 'status', header: 'Trạng thái', dataAccessor: (row) => this.statusToText(row.status) },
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

        this.loadBooths();
    }

    fetchBySort(event: Sort) : void{
        this._boothService.fetchBySort(event.active, event.direction)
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

    loadBooths() : void{
        this._boothService.fetch()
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
                error: (err) => console.error('Error loading booth', err)
            })
    }

    selectStatusFilter(status: Status | undefined): void {
        this.selectedStatus.set(status);

        if (status === undefined) {
            this._boothService.clearParams(ParamKey.Status);
        } else {
            this._boothService.setParam(ParamKey.Status, status);
        }
        this._boothService.setParam(ParamKey.PageIndex, 0);
        this.loadBooths();
    }

    onSearchInput(value: string) : void {
        this._boothService.setParam(ParamKey.Search, value);
        this._boothService.setParam(ParamKey.PageIndex, 0);
        this.loadBooths();
    }


    fetchByPage(event: PageEvent) : void {
        this._boothService.fetchByPage(event)
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe({
                next: (result) => {
                    this.dataSource.data = result.data;
                    this.totalCount.set(result.totalCount);
                    this.totalPages.set(result.totalPages);
                    this.pageIndex.set(result.index)
                },
                error: (err) => console.error('Error paging booths', err)
            });
    }

    deleteBooth(id: string, event: Event) : void{
        event.stopPropagation();

        this._boothService.deleteBooth(id)
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe({
                next: () => this.loadBooths(),
                error: (err) => console.error('Error deleting booth', err)
            })
    }

    openBoothDialog(source?: Booth): void{
        this._dialog.open(PhototakBoothForm, { data: source})
                    .afterClosed()
                    .pipe(take(1), filter(Boolean))
                    .subscribe(() => this.loadBooths())
    }

    statusToText(status: Status): string {
        switch (status) {
            case Status.ERROR: return 'Lỗi';
            case Status.OFFLINE: return 'Tạm ngưng';
            case Status.ONLINE: return 'Hoạt động';
            default: return 'Undefined';
        }
    }

    parseStatus(value: string): Status | undefined {
        return value === '' ? undefined : (Number(value) as Status);
    }

    setStorage(boothId: string, paperMax?: number, ribbonMax?: number): void {
        if (paperMax !== undefined && paperMax !== null) {
            this.paperMax.set(paperMax);
        }
        if (ribbonMax !== undefined && ribbonMax !== null) {
            this.ribbonMax.set(ribbonMax);
        }

        this._boothService.setStorage(boothId, this.paperMax(), this.ribbonMax())
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe({
                next: () => this.loadBooths(),
                error: (err) => console.error('Error setting storage', err),
            });
    }

    openStorageEditor(booth: Booth): void {
        this.paperMaxInput.set(booth.paperMax ?? 0);
        this.ribbonMaxInput.set(booth.ribbonMax ?? 0);
    }

    confirmStorage(boothId: string): void {
        this.setStorage(boothId, this.paperMaxInput() ?? undefined, this.ribbonMaxInput() ?? undefined);
    }
}