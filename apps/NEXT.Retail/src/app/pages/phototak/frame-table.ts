import { AuthorizeDirective } from '@next.client/shared';
import { Permissions } from '../../utils/permissions';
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
import { LayoutType, TableColumnTogglerComponent, TableSearchBarComponent } from "@next.client/shared";
import { PhototakFrameService } from "../../services/phototak-frame.service";
import { MatTableDataSource } from "@angular/material/table";
import { Frame } from "../../models/phototak/frame";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { ParamKey } from "../../models/shared/param-key";
import { PhototakFrameForm } from "../../components/phototak-frame-form";
import { filter, take } from "rxjs";
import { MatCheckboxModule } from "@angular/material/checkbox";
import { MatMenuModule } from "@angular/material/menu";
import { MatTooltipModule } from "@angular/material/tooltip";

@Component({
    selector: 'frame',
    imports: [
        AuthorizeDirective,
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
        MatTooltipModule,
        MatSelectModule,
        MatSortModule,
        ReactiveFormsModule,
        TableColumnTogglerComponent,
        TableSearchBarComponent,
    ],
    template: `
        <section class="flex flex-col gap-2 mb-2">
            <div class="flex flex-wrap-reverse justify-end gap-2">
                <table-search-bar
                    i18n-placeholder="@@photobooth.searchFrames" placeholder="Tìm kiếm frame..."
                    (search)="onSearchInput($event)"
                ></table-search-bar>

                <div class="flex gap-x-2 justify-end">
                    <div class="flex gap-x-2 justify-end">
                        <table-column-toggler
                            [columns]="_allColumns"
                            [toggledColumnsNames]="visibleColumnNamesArray()"
                            (toggled)="setDisplayedColumnsNames($event)"
                        ></table-column-toggler>

                        <button *authBy="P.FrameWrite" mat-flat-button (click)="openFrameDialog()" aria-label="Add branch">
                            <mat-icon>add</mat-icon>
                            <span i18n="@@photobooth.addFrame" class="hidden sm:inline-block">Thêm frame</span>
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
                        <p i18n="@@photobooth.noDataFound" class="my-10 text-[var(--mat-sys-outline-variant)]">Không tìm thấy dữ liệu</p>
                    </td>
                </tr>

                <ng-container *dCellDef="'frameName'; let frame">
                    {{ frame.frameName }}
                </ng-container>

                <ng-container *dCellDef="'topicName'; let frame">
                    <div class="topic-chips">
                        @for (topic of visibleTopics(frame, 2); track topic.topicId) {
                            <span class="topic-chip" [attr.data-layout]="topic.layoutType" [matTooltip]="layoutToText(topic.layoutType)">
                                <span class="topic-dot"></span>{{ topic.topicName }}
                            </span>
                        } @empty {
                            <span class="text-[var(--mat-sys-outline)]">-</span>
                        }
                        @if (hiddenTopicCount(frame, 2) > 0) {
                            <span
                                class="topic-chip topic-more"
                                [matTooltip]="hiddenTopicNames(frame, 2)"
                                matTooltipClass="whitespace-pre-line"
                            >+{{ hiddenTopicCount(frame, 2) }}</span>
                        }
                    </div>
                </ng-container>

                <ng-container *dCellDef="'layoutType'; let frame">
                    <span
                        *ngFor="let layoutType of getUniqueLayouts(frame)"
                        class="whitespace-nowrap mr-1 rounded-lg px-2 py-1 text-xs font-medium"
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
                        <span i18n="@@photobooth.layout">Bố cục</span>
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
                            <button i18n="@@photobooth.all" mat-menu-item (click)="selectLayoutFilter(undefined)">Tất cả</button>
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
                                    <span i18n="@@photobooth.topic2" class="w-32 shrink-0 text-[var(--mat-sys-outline)]">Chủ đề:</span>
                                    <div class="topic-chips">
                                    @for (topic of visibleTopics(frame, 99); track topic.topicId) {
                                        <span class="topic-chip" [attr.data-layout]="topic.layoutType" [matTooltip]="layoutToText(topic.layoutType)">
                                            <span class="topic-dot"></span>{{ topic.topicName }}
                                        </span>
                                    } @empty {
                                        <span class="text-[var(--mat-sys-outline)]">-</span>
                                    }
                                    @if (hiddenTopicCount(frame, 99) > 0) {
                                        <span
                                            class="topic-chip topic-more"
                                            [matTooltip]="hiddenTopicNames(frame, 99)"
                                            matTooltipClass="whitespace-pre-line"
                                        >+{{ hiddenTopicCount(frame, 99) }}</span>
                                    }
                                </div>
                                </div>

                                <div class="flex py-2.5">
                                    <span i18n="@@photobooth.layout2" class="w-32 shrink-0 text-[var(--mat-sys-outline)]">Bố cục:</span>
                                    <!-- Cùng kiểu badge với cột "Bố cục" của bảng -->
                                    <div class="flex flex-wrap items-center gap-1">
                                        @for (layoutType of getUniqueLayouts(frame); track layoutType) {
                                            <span
                                                class="whitespace-nowrap rounded-lg px-2 py-1 text-xs font-medium"
                                                [ngClass]="{
                                                    'bg-blue-50 text-blue-700': layoutType === layout.FourCut,
                                                    'bg-purple-50 text-purple-700': layoutType === layout.EightCut,
                                                    'bg-teal-50 text-teal-700': layoutType === layout.MultiCut
                                                }"
                                            >
                                                {{ layoutToText(layoutType) }}
                                            </span>
                                        } @empty {
                                            <span class="text-[var(--mat-sys-outline)]">-</span>
                                        }
                                    </div>
                                </div>

                                <div class="flex py-2.5">
                                    <span i18n="@@photobooth.branch2" class="w-32 shrink-0 text-[var(--mat-sys-outline)]">Chi nhánh:</span>
                                    <span class="font-medium">
                                        {{ frame.branchName ?? '-' }}
                                    </span>
                                </div>

                            </div>

                            <!-- Cột phải: actions -->
                            <div class="flex flex-col justify-start gap-2">
                                <button *authBy="P.FrameWrite"
                                    mat-button
                                    class="!text-[#003EBE]"
                                    (click)="openFrameDialog(frame)"
                                >
                                    <mat-icon>edit</mat-icon>
                                    <ng-container i18n="@@photobooth.edit">Sửa</ng-container>
                                </button>

                                <button *authBy="P.FrameDelete"
                                    mat-button
                                    class="!text-red-600"
                                    (click)="deleteFrame(frame.frameId, $event)"
                                >
                                    <mat-icon>delete</mat-icon>
                                    <ng-container i18n="@@photobooth.delete">Xóa</ng-container>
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

        /* Cột "Chủ đề": chip gọn, màu chấm theo bố cục (giống cột Bố cục) */
        .topic-chips {
            display: flex;
            flex-wrap: wrap;
            gap: 4px;
            max-width: 280px;
            padding: 4px 0;
        }
        .topic-chip {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            max-width: 160px;
            padding: 2px 10px;
            border-radius: 999px;
            border: 1px solid var(--mat-sys-outline-variant);
            background: var(--mat-sys-surface-container-low);
            font-size: 12px;
            line-height: 18px;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }
        .topic-dot {
            flex: none;
            width: 6px;
            height: 6px;
            border-radius: 50%;
            background: var(--mat-sys-outline);
        }
        .topic-chip[data-layout='1'] .topic-dot { background: #1d4ed8; }
        .topic-chip[data-layout='2'] .topic-dot { background: #7e22ce; }
        .topic-chip[data-layout='3'] .topic-dot { background: #0f766e; }
        .topic-more {
            cursor: default;
            font-weight: 500;
            color: var(--mat-sys-primary);
            background: var(--mat-sys-primary-container);
            border-color: transparent;
        }
    `,
})
export class FrameTable implements AfterViewInit{
    readonly P = Permissions;
    private readonly _frameService = inject(PhototakFrameService);
    private readonly _destroyRef = inject(DestroyRef);
    readonly _dialog = inject(MatDialog);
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
        { name: 'topicName', header: $localize`:@@photobooth.topic:Chủ đề`, dataAccessor: (row) => this.getTopicNames(row) },
        { name: 'layoutType', header: $localize`:@@photobooth.layout:Bố cục`, dataAccessor: (row) => this.getLayoutTexts(row) },
        { name: 'branchName', header: $localize`:@@photobooth.branch:Chi nhánh`, dataAccessor: (row) => row.branchName ?? '_' },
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

    /** Cột chủ đề: chỉ hiện vài chip đầu (sắp theo tên), phần còn lại gom vào "+N" có tooltip. */
    private sortedTopics(frame: Frame) {
        return [...(frame.topics ?? [])].sort((a, b) => a.topicName.localeCompare(b.topicName, 'vi'));
    }

    visibleTopics(frame: Frame, max: number) {
        return this.sortedTopics(frame).slice(0, max);
    }

    hiddenTopicCount(frame: Frame, max: number): number {
        return Math.max(0, (frame.topics?.length ?? 0) - max);
    }

    hiddenTopicNames(frame: Frame, max: number): string {
        return this.sortedTopics(frame).slice(max).map((t) => `• ${t.topicName} (${this.layoutToText(t.layoutType)})`).join('\n');
    }

    getTopicNames(frame: Frame): string {
        return frame.topics?.length ? frame.topics.map(t => t.topicName).join(', ') : '-';
    }

    getLayoutTexts(frame: Frame): string {
        const layouts = this.getUniqueLayouts(frame);
        return layouts.length ? layouts.map(l => this.layoutToText(l)).join(', ') : '-';
    }

    /** Bố cục không trùng, theo thứ tự 4-cut → 8-cut → multi-cut (dùng chung cho cột và dòng mở rộng). */
    getUniqueLayouts(frame: Frame): LayoutType[] {
        return Array.from(new Set(frame.topics?.map(t => t.layoutType) ?? [])).sort((a, b) => a - b);
    }
}