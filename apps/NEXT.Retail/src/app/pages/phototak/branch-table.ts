import { AuthorizeDirective } from '@next.client/shared';
import { Permissions } from '../../utils/permissions';
import { CommonModule } from "@angular/common";
import { AfterViewInit, Component, computed, DestroyRef, inject, signal, viewChild } from "@angular/core";
import { PhototakBranchService } from "../../services/phototak-branch.service";
import { PhototakBranch } from "../../models/company/phototak-branch";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { Status, TableColumnTogglerComponent } from "@next.client/shared";
import { ParamKey } from "../../models/shared/param-key";
import { filter, take } from "rxjs";
import { MatDialog } from "@angular/material/dialog";
import { PhototakBranchFormDialog } from "../../components/phototak-branch-dialog";
import { DColumn, DTableModule } from "@next.client/d-mat-kit";
import { MatTableDataSource } from "@angular/material/table";
import { MatPaginator, MatPaginatorModule, PageEvent } from "@angular/material/paginator";
import { MatSort, MatSortModule, Sort } from "@angular/material/sort";
import { MatIconModule } from "@angular/material/icon";
import { MatButtonModule } from "@angular/material/button";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";
import { TableSearchBarComponent } from "@next.client/shared";
import { MatSelectModule } from "@angular/material/select";
import { MatMenuModule } from "@angular/material/menu";
import { MatCheckboxModule } from "@angular/material/checkbox";
import { BoothsInBranchTable } from "../../components/phototak-booths-in-branch-form";
import { MatTabsModule } from "@angular/material/tabs";
import { ServerDatePipe } from '../../utils/server-date';
import { ActivatedRoute } from "@angular/router";

@Component({
    selector: 'branch',
    imports: [
        AuthorizeDirective,
        ServerDatePipe,
BoothsInBranchTable,
        TableSearchBarComponent,
        CommonModule,
        DTableModule,
        MatCheckboxModule,
        MatPaginatorModule,
        MatMenuModule,
        MatSortModule,
        MatSelectModule,
        MatIconModule,
        MatButtonModule,
        MatFormFieldModule,
        MatInputModule,
        MatTabsModule,
        TableColumnTogglerComponent,
    ],
    template: `
        <section class="flex flex-col gap-2 mb-2">
            <div class="flex flex-wrap-reverse justify-end gap-2">
                <table-search-bar
                    i18n-placeholder="@@photobooth.searchBranches" placeholder="Tìm kiếm chi nhánh..."
                    (search)="onSearchInput($event)"
                ></table-search-bar>

                <div class="flex gap-x-2 justify-end">
                    <div class="flex gap-x-2 justify-end">
                        <table-column-toggler
                            [columns]="_allColumns"
                            [toggledColumnsNames]="visibleColumnNamesArray()"
                            (toggled)="setDisplayedColumnsNames($event)"
                        ></table-column-toggler>

                        <button *authBy="P.BranchWrite" mat-flat-button (click)="openBranchDialog()" aria-label="Add branch">
                            <mat-icon>add</mat-icon>
                            <span i18n="@@photobooth.addBranch" class="hidden sm:inline-block">Thêm chi nhánh</span>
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
                [trackBy]="trackByBranch"
            >
                <tr *matNoDataRow>
                    <td [attr.colspan]="column().length" class="text-center">
                        <p i18n="@@photobooth.noDataFound" class="my-10 text-[var(--mat-sys-outline-variant)]">Không tìm thấy dữ liệu</p>
                    </td>
                </tr>

                <ng-container *dCellDef="'branchCode'; let branch">
                    {{ branch.branchCode ?? '-' }}
                </ng-container>

                <ng-container *dCellDef="'branchName'; let branch">
                    {{ branch.infor?.branchName ?? '-' }}
                </ng-container>

                <ng-container *dCellDef="'address'; let branch">
                    {{ branch.address ?? '-' }}
                </ng-container>

                <ng-container *dCellDef="'monthlyRevenue'; let branch">
                    {{ (branch.monthlyRevenue ?? 0) | currency : 'VND' : 'symbol' : '1.0-0' }}
                </ng-container>

                <ng-container *dCellDef="'status'; let branch">
                    <span
                        class="whitespace-nowrap rounded-lg px-2 py-1 text-xs font-medium"
                        [ngClass]="{
                            'bg-green-50 text-green-700': (branch.status ?? Status.OFFLINE) === Status.ONLINE,
                            'bg-red-50 text-red-700': (branch.status ?? Status.OFFLINE) === Status.ERROR,
                            'bg-amber-50 text-amber-700': (branch.status ?? Status.OFFLINE) === Status.OFFLINE
                        }"
                    >
                        {{ statusToText(branch.status ?? Status.OFFLINE) }}
                    </span>
                </ng-container>

                <ng-container *dHeaderCellDef="'status'">
                    <div class="flex items-center gap-1">
                        <span i18n="@@photobooth.status">Trạng thái</span>
                        <button
                            mat-icon-button
                            class="!h-6 !w-6 !min-w-0 !p-0 !leading-6 flex items-center justify-center"
                            [matMenuTriggerFor]="statusMenu"
                            (click)="$event.stopPropagation()"
                            i18n-aria-label="@@photobooth.filterByStatus" aria-label="Lọc trạng thái"
                        >
                            <mat-icon
                                class="!text-base"
                                [class.text-[var(--mat-sys-primary)]]="selectedStatus() !== undefined"
                            >
                                filter_list
                            </mat-icon>
                        </button>
                        <mat-menu #statusMenu="matMenu">
                            <button i18n="@@photobooth.all" mat-menu-item (click)="selectStatusFilter(undefined)">Tất cả</button>
                            <button i18n="@@photobooth.active" mat-menu-item (click)="selectStatusFilter(Status.ONLINE)">Hoạt động</button>
                            <button i18n="@@photobooth.inactive" mat-menu-item (click)="selectStatusFilter(Status.OFFLINE)">Tạm ngưng</button>
                            <button i18n="@@photobooth.error" mat-menu-item (click)="selectStatusFilter(Status.ERROR)">Lỗi</button>
                        </mat-menu>
                    </div>
                </ng-container>

                <ng-container *dExpandableRowDef="let branch">
                    <article class="m-3 border border-[var(--mat-sys-outline-variant)] rounded-xl overflow-hidden bg-[var(--mat-sys-surface-container-lowest)]">
                        <mat-tab-group mat-stretch-tabs="false" mat-align-tabs="start">
                            <mat-tab i18n-label="@@photobooth.branchInformation" label="Thông tin chi nhánh">
                                <div class="px-6 py-5">
                                    <p class="mb-4 text-base font-semibold text-[#003EBE]">
                                        {{ branch.infor?.branchName ?? '-' }}
                                    </p>

                                    <div class="flex gap-10">

                                        <!-- Ảnh placeholder -->
                                        <div
                                            class="flex h-32 w-40 shrink-0 items-center justify-center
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
                                                <span i18n="@@photobooth.branchCode4" class="w-36 shrink-0 text-[var(--mat-sys-outline)]">Mã CN:</span>
                                                <span class="font-medium text-[#003EBE]">
                                                    {{ branch.branchCode ?? '-' }}
                                                </span>
                                            </div>

                                            <div class="flex py-2.5">
                                                <span i18n="@@photobooth.manager2" class="w-36 shrink-0 text-[var(--mat-sys-outline)]">Quản lý:</span>
                                                <span class="font-medium">
                                                    {{ branch.managerName ?? '-' }}
                                                </span>
                                            </div>

                                            <div class="flex py-2.5">
                                                <span i18n="@@photobooth.phoneNumber2" class="w-36 shrink-0 text-[var(--mat-sys-outline)]">Số điện thoại:</span>
                                                <span class="font-medium">
                                                    {{ branch.phoneNumber ?? '-' }}
                                                </span>
                                            </div>
                                        </div>

                                        <!-- Cột phải -->
                                        <div class="flex-1 divide-y divide-[#E5E5E5] text-sm">
                                            <div class="flex py-2.5">
                                                <span i18n="@@photobooth.createdBy2" class="w-32 shrink-0 text-[var(--mat-sys-outline)]">Người tạo:</span>
                                                <span class="font-medium">
                                                    {{ branch.creator ?? '-' }}
                                                </span>
                                            </div>

                                            <div class="flex py-2.5">
                                                <span i18n="@@photobooth.createdAt2" class="w-32 shrink-0 text-[var(--mat-sys-outline)]">Ngày tạo:</span>
                                                <span class="font-medium">
                                                    {{ branch.createAt | serverDate: 'dd/MM/yyyy' }}
                                                </span>
                                            </div>
                                        </div>

                                    </div>

                                    <!-- Action -->
                                    <div class="mt-4 flex justify-end gap-4">
                                        <button *authBy="P.BranchWrite"
                                            mat-button
                                            class="!text-[#003EBE]"
                                            (click)="openBranchDialog(branch)"
                                        >
                                            <mat-icon>edit</mat-icon>
                                            <ng-container i18n="@@photobooth.edit">Sửa</ng-container>
                                        </button>

                                        <button *authBy="P.BranchDelete"
                                            mat-button
                                            class="!text-red-600"
                                            (click)="deleteBranch(branch.infor.id, $event)"
                                        >
                                            <mat-icon>delete</mat-icon>
                                            <ng-container i18n="@@photobooth.delete">Xóa</ng-container>
                                        </button>
                                    </div>
                                </div>
                            </mat-tab>

                            <mat-tab label="Booth">
                                <ng-template matTabContent>
                                    <booths-in-branch-table [branchId]="branch.infor.id"></booths-in-branch-table>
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
    styles: [
        `
        :host {
            @apply p-2 !pt-1 sm:p-4;
        }
        `,
    ],
})
export class BranchTable implements AfterViewInit {
    readonly P = Permissions;
    private readonly _branchService = inject(PhototakBranchService);
    private readonly _destroyRef = inject(DestroyRef);
    private readonly _route = inject(ActivatedRoute);
    
    readonly searchTerm = signal('');
    readonly Status = Status;
    readonly trackByBranch = (_: number, branch: PhototakBranch) => branch.infor?.id ?? 0;
    dataSource = new MatTableDataSource<PhototakBranch>([])
    private readonly _matSort = viewChild.required(MatSort);
    private readonly _matPaginator = viewChild.required(MatPaginator);
    readonly totalCount = signal(0);
    readonly totalPages = signal(0);
    readonly pageIndex = signal(0);
    readonly hasNextPage = computed(() => this.pageIndex() < this.totalPages() - 1);
    readonly hasPreviousPage = computed(() => this.pageIndex() > 0);
    readonly _dialog = inject(MatDialog);
    readonly expandedBranchIds = signal<Set<number>>(new Set());
    readonly selectedStatus = signal<Status | undefined>(undefined);

    readonly _allColumns: DColumn<PhototakBranch>[] = [
        { name: 'branchName', header: $localize`:@@photobooth.branchName:Tên chi nhánh`, dataAccessor: (row) => row.infor?.branchName ?? '' },
        { name: 'address', header: $localize`:@@photobooth.address:Địa chỉ`, dataAccessor: (row) => row.address ?? '' },
        { name: 'monthlyRevenue', header: $localize`:@@photobooth.monthlyRevenue:Doanh thu tháng`, dataAccessor: (row) => `${row.monthlyRevenue ?? 0}` },
        { name: 'totalBooth', header: $localize`:@@photobooth.booths:Số booth`, dataAccessor: (row) => `${row.totalBooths}` },
        { name: 'activeBooths', header: $localize`:@@photobooth.activeBooths:Booth hoạt động`, dataAccessor: (row) => `${row.activeBooths}` },
        { name: 'status', header: $localize`:@@photobooth.status:Trạng thái`, dataAccessor: (row) => this.statusToText(row.status ?? Status.OFFLINE) },
        { name: 'actions', header: '', dataAccessor: () => '' },
    ];

    private readonly _lockedColumnNames = new Set(['branchName', 'actions']);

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

    const searchFromQuery = this._route.snapshot.queryParamMap.get('search');

    if (searchFromQuery) {
        this.searchTerm.set(searchFromQuery);
        this.onSearchInput(searchFromQuery);
    } else {
        this.loadBranches();
    }
}

    loadBranches(): void {
        this._branchService.fetch() 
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
                error: (err) => console.error('Error loading branches', err)
            })
    }

    fetchBySort(event: Sort): void {
        this._branchService.fetchBySort(event.active, event.direction) 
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

    selectStatusFilter(status: Status | undefined): void {
        this.selectedStatus.set(status);

        if (status === undefined) {
            this._branchService.clearParams(ParamKey.Status);
        } else {
            this._branchService.setParam(ParamKey.Status, status);
        }
        this._branchService.setParam(ParamKey.PageIndex, 0);
        this.loadBranches();
    }

    onSearchInput(value: string): void {
        this._branchService.setParam(ParamKey.Search, value);
        this._branchService.setParam(ParamKey.PageIndex, 0);
        this.loadBranches();
    }

    fetchByPage(event: PageEvent): void {
        this._branchService.fetchByPage(event) 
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
                error: (err) => console.error('Error paging branches', err),
            });
    }

    deleteBranch(id: number, event: Event): void {
        event.stopPropagation();

        this._branchService.deleteBranch(id)
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe({
                next: () => this.loadBranches(),
                error: (error) => console.error('Error deleting branch:', error),
            });
    }

    openBranchDialog(source?: PhototakBranch): void {
        this._dialog.open(PhototakBranchFormDialog, { data: source })
            .afterClosed()
            .pipe(take(1), filter(Boolean))
            .subscribe(() => this.loadBranches())
    }

    toggleExpand(branchId: number): void {
        this.expandedBranchIds.update((current) => {
            const next = new Set(current);
            if (next.has(branchId)) {
                next.delete(branchId);
            } else {
                next.add(branchId);
            }
            return next;
        });
    }

    isExpanded(branchId: number): boolean {
        return this.expandedBranchIds().has(branchId);
    }

    statusToText(status: Status): string {
        switch (status) {
            case Status.ERROR: return $localize`:@@photobooth.error:Lỗi`;
            case Status.OFFLINE: return $localize`:@@photobooth.inactive:Tạm ngưng`;
            case Status.ONLINE: return $localize`:@@photobooth.active:Hoạt động`;
            default: return 'Undefined';
        }
    }

    parseStatus(value: string): Status | undefined {
        return value === '' ? undefined : (Number(value) as Status);
    }
}