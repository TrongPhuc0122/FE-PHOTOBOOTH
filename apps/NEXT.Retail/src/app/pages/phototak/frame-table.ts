import { AfterViewInit, Component, computed, DestroyRef, inject, signal, viewChild } from "@angular/core";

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
import { SelectSearchComponent, ValidationMessages } from "@next/d-mat-component";
import { LayoutType, TableColumnTogglerComponent, TableSearchBarComponent } from "@next.client/shared";
import { SummaryStripComponent } from "../../components/summery";
import { PhototakFrameService } from "../../services/phototak-frame.service";
import { SelectOptions } from "../../utils/select-options";
import { MatTableDataSource } from "@angular/material/table";
import { Frame } from "../../models/phototak/frame";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { ParamKey } from "../../models/shared/param-key";
import { PhototakFrameForm } from "../../components/phototak-frame-form";
import { filter, take } from "rxjs";
import { MatCheckboxModule } from "@angular/material/checkbox";
import { MatMenuModule } from "@angular/material/menu";

@Component({
    selector: 'frame',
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
        MatSelectModule,
        MatSortModule,
        ReactiveFormsModule,
        SelectSearchComponent,
        SummaryStripComponent,
        TableColumnTogglerComponent,
        TableSearchBarComponent,
        ValidationMessages,
    ],
    template: `
        <section class="flex flex-col gap-2 mb-2">
            <div class="flex flex-wrap-reverse justify-end gap-2">
                <table-search-bar
                    placeholder="Tìm kiếm frame..."
                    (search)="onSearchInput($event)"
                ></table-search-bar>

                <div class="flex gap-x-2 justify-end">
                    <div class="flex gap-x-2 justify-end">
                        <table-column-toggler
                            [columns]="_allColumns"
                            [toggledColumnsNames]="visibleColumnNamesArray()"
                            (toggled)="setDisplayedColumnsNames($event)"
                        ></table-column-toggler>

                        <button mat-flat-button (click)="openFrameDialog()" aria-label="Add branch">
                            <mat-icon>add</mat-icon>
                            <span class="hidden sm:inline-block">Thêm frame</span>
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
                [trackBy]="trackByFrame"
            >
                <tr *matNoDataRow>
                    <td [attr.colspan]="column().length" class="text-center">
                        <p class="my-10 text-[var(--mat-sys-outline-variant)]">Không tìm thấy dữ liệu</p>
                    </td>
                </tr>

                <ng-container *dCellDef="'frameName'; let frame">
                    {{ frame.frameName }}
                </ng-container>

                <ng-container *dCellDef="'topicName'; let frame">
                    {{ getTopicNames(frame) }}
                </ng-container>

                <ng-container *dCellDef="'layoutType'; let frame">
                    <span
                        *ngFor="let layoutType of getUniqueLayouts(frame)"
                        class="mr-1 rounded-lg px-2 py-1 text-xs font-medium"
                        [ngClass]="{
                            'bg-blue-50 text-blue-700': layoutType === layout.FourCut,
                            'bg-purple-50 text-purple-700': layoutType === layout.EightCut,
                            'bg-teal-50 text-teal-700': layoutType === layout.MultiCut
                        }"
                    >
                        {{ layoutToText(layoutType) }}
                    </span>
                </ng-container>

                <ng-container *dCellDef="'branchName'; let frame">
                    {{ frame.branchName ?? '_'}}
                </ng-container>

                <ng-container *dHeaderCellDef="'layoutType'">
                    <div class="flex items-center gap-1">
                        <span>Bố cục</span>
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
                            <button mat-menu-item (click)="selectLayoutFilter(undefined)">Tất cả</button>
                            <button mat-menu-item (click)="selectLayoutFilter(layout.FourCut)">4-cut</button>
                            <button mat-menu-item (click)="selectLayoutFilter(layout.EightCut)">8-cut</button>
                            <button mat-menu-item (click)="selectLayoutFilter(layout.MultiCut)">n-cut</button>
                        </mat-menu>

                    </div>
                </ng-container>

                <ng-container *dExpandableRowDef="let frame">
                    <div class="px-6 py-5">

                        <!-- Tiêu đề frame -->
                        <p class="mb-4 text-base font-semibold text-[#003EBE]">
                            {{ frame.frameName ?? '-' }}
                        </p>

                        <div class="flex gap-10">

                            <!-- Preview ghép 3 lớp -->
                            <div class="relative h-48 w-48 shrink-0 overflow-hidden rounded bg-[#F0F0F0]">
                                <img [src]="frame.background" class="absolute inset-0 h-full w-full object-cover" />
                                <img [src]="frame.subject" class="absolute inset-0 h-full w-full object-cover" />
                                <img [src]="frame.overlay" class="absolute inset-0 h-full w-full object-cover" />
                            </div>

                            <!-- Cột trái -->
                            <div class="flex-1 divide-y divide-[#E5E5E5] text-sm">

                                <div class="flex py-2.5">
                                    <span class="w-32 shrink-0 text-[var(--mat-sys-outline)]">
                                        Chủ đề:
                                    </span>
                                    <span class="font-medium text-[#003EBE]">
                                        {{ frame.topicName ?? '-' }}
                                    </span>
                                </div>

                                <div class="flex py-2.5">
                                    <span class="w-32 shrink-0 text-[var(--mat-sys-outline)]">
                                        Bố cục:
                                    </span>
                                    <span class="font-medium">
                                        {{ layoutToText(frame.layoutType) }}
                                    </span>
                                </div>

                                <div class="flex py-2.5">
                                    <span class="w-32 shrink-0 text-[var(--mat-sys-outline)]">
                                        Chi nhánh:
                                    </span>
                                    <span class="font-medium">
                                        {{ frame.branchName ?? '-' }}
                                    </span>
                                </div>

                            </div>

                            <!-- Cột phải: actions -->
                            <div class="flex flex-col justify-start gap-2">
                                <button
                                    mat-button
                                    class="!text-[#003EBE]"
                                    (click)="openFrameDialog(frame)"
                                >
                                    <mat-icon>edit</mat-icon>
                                    Sửa
                                </button>

                                <button
                                    mat-button
                                    class="!text-red-600"
                                    (click)="deleteFrame(frame.frameId, $event)"
                                >
                                    <mat-icon>delete</mat-icon>
                                    Xóa
                                </button>

                            </div>

                        </div>

                    </div>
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
export class FrameTable implements AfterViewInit{
    private readonly _frameService = inject(PhototakFrameService);
    private readonly _destroyRef = inject(DestroyRef);
    readonly _dialog = inject(MatDialog);
    readonly selectOptions = inject(SelectOptions);
    private readonly _matPaginator = viewChild.required(MatPaginator);

    // object
    readonly layout = LayoutType;
    readonly expandedFrameIds = signal<Set<number>>(new Set());
    dataSource = new MatTableDataSource<Frame>([]);
    readonly trackByFrame = (_: number, frame: Frame) => frame.frameId;
    readonly selectedStatus = signal<LayoutType | undefined>(undefined);

    // page
    readonly totalCount = signal(0);
    readonly totalPages = signal(0);
    readonly pageIndex = signal(0);
    readonly hasNextPage = computed(() => this.pageIndex() < this.totalPages() - 1);
    readonly hasPreviousPage = computed(() => this.pageIndex() > 0);
    private readonly _matSort = viewChild.required(MatSort);
    private readonly REQUIRED_WIDTH = 1200;
    private readonly REQUIRED_HEIGHT = 1800;

    readonly _allColumns: DColumn<Frame>[] = [
        { name: 'frameName', header: 'Frame', dataAccessor: (row) => row.frameName },
        { name: 'topicName', header: 'Chủ đề', dataAccessor: (row) => this.getTopicNames(row) },
        { name: 'layoutType', header: 'Bố cục', dataAccessor: (row) => this.getLayoutTexts(row) },
        { name: 'branchName', header: 'Chi nhánh', dataAccessor: (row) => row.branchName ?? '_' },
    ];

    private readonly _lockedColumnNames = new Set(['frameName']);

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

        this.loadFrames();
    }

    fetchBySort(event: Sort) : void{
        this._frameService.fetchBySort(event.active, event.direction)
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

    loadFrames() : void {
        this._frameService.fetch()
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

    selectLayoutFilter(layout: LayoutType | undefined) : void {
        this.selectedStatus.set(layout);

        if(layout === undefined){
            this._frameService.clearParams(ParamKey.Layout);
        }
        else {
            this._frameService.setParam(ParamKey.Layout, layout);
        }
        this._frameService.setParam(ParamKey.PageIndex, 0);
        this.loadFrames();
    }

    onSearchInput(value: string) : void {
        this._frameService.setParam(ParamKey.Search, value);
        this._frameService.setParam(ParamKey.PageIndex, 0);
        this.loadFrames();
    }
    
    fetchByPage(event: PageEvent) : void {
        this._frameService.fetchByPage(event)
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe({
                next: (result) => {
                    this.dataSource.data = result.data;
                    this.totalCount.set(result.totalCount);
                    this.totalPages.set(result.totalPages);
                    this.pageIndex.set(result.index)
                },
                error: (err) => console.error('Error paging frames', err)
            });
    }

    openFrameDialog(source?: Frame): void{
        this._dialog.open(PhototakFrameForm, { data: source})
                    .afterClosed()
                    .pipe(take(1), filter(Boolean))
                    .subscribe(() => this.loadFrames());
    }

    deleteFrame(id: number, event: Event): void{
        event.stopPropagation();

        this._frameService.deleteFrame(id)
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe({
                next: () => this.loadFrames(),
                error: (err) => console.error('Error deleting frame', err)
            });
    }

    layoutToText(layout: LayoutType) : string{
        switch(layout){
            case LayoutType.FourCut:
                    return '4-cut';
            case LayoutType.EightCut:
                    return '8-cut';
            case LayoutType.MultiCut:
                    return 'n-cut';
            default:
                    return '';
        }
    }

    getTopicNames(frame: Frame): string {
        return frame.topics?.length ? frame.topics.map(t => t.topicName).join(', ') : '-';
    }

    getLayoutTexts(frame: Frame): string {
        return frame.topics?.length
            ? frame.topics.map(t => this.layoutToText(t.layoutType)).join(', ')
            : '-';
    }

    getUniqueLayouts(frame: Frame): LayoutType[] {
        return Array.from(new Set(frame.topics?.map(t => t.layoutType) ?? []));
    }
}