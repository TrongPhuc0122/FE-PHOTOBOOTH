import { AuthorizeDirective } from '@next.client/shared';
import { Permissions } from '../../utils/permissions';
import { AfterViewInit, Component, computed, DestroyRef, inject, signal, viewChild } from "@angular/core";
import { PhototakTopicService } from "../../services/phototak-topic.service";
import { MatDialog, MatDialogModule } from "@angular/material/dialog";
import { MatPaginator, MatPaginatorModule, PageEvent } from "@angular/material/paginator";
import { LayoutType, TableColumnTogglerComponent, TableSearchBarComponent } from "@next.client/shared";
import { MatTableDataSource } from "@angular/material/table";
import { Topic } from "../../models/phototak/topic";
import { MatSort, MatSortModule, Sort } from "@angular/material/sort";
import { DColumn, DTableModule } from "@next.client/d-mat-kit";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { CommonModule } from "@angular/common";
import { MatButtonModule } from "@angular/material/button";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatSelectModule } from "@angular/material/select";
import { ReactiveFormsModule } from "@angular/forms";
import { ParamKey } from "../../models/shared/param-key";
import { filter, take } from "rxjs";
import { PhototakTopicForm } from "../../components/phototak-topic-form";
import { MatCheckboxModule } from "@angular/material/checkbox";
import { MatMenuModule } from "@angular/material/menu";
import { MatTabsModule } from "@angular/material/tabs";
import { FrameTab } from "../../components/phototak-frame-tab";

@Component({
    selector: 'topic',
    imports: [
        AuthorizeDirective,
        CommonModule,
        DTableModule,
        FrameTab,
        MatDialogModule,
        MatCheckboxModule,
        MatButtonModule,
        MatFormFieldModule,
        MatIconModule,
        MatInputModule,
        MatPaginatorModule,
        MatMenuModule,
        MatTabsModule,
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
                    i18n-placeholder="@@photobooth.searchTopics" placeholder="Tìm kiếm chủ đề..."
                    (search)="onSearchInput($event)"
                ></table-search-bar>

                <div class="flex gap-x-2 justify-end">
                    <table-column-toggler
                            [columns]="_allColumns"
                            [toggledColumnsNames]="visibleColumnNamesArray()"
                            (toggled)="setDisplayedColumnsNames($event)"
                        ></table-column-toggler>
                        
                    <button *authBy="P.TopicWrite" mat-flat-button (click)="openTopicDialog()" aria-label="Add topic">
                        <mat-icon>add</mat-icon>
                        <span i18n="@@photobooth.addTopic" class="hidden sm:inline-block">Thêm chủ đề</span>
                    </button>
                </div>
            </div>
        </section>

        <section class="relative border-t border-b border-[var(--mat-sys-surface-container-high)]">
            <d-table
                matSort
                [columns]="column()"
                [dataSource]="dataSource"
                [trackBy]="trackByTopic"
            >
                <tr *matNoDataRow>
                    <td [attr.colspan]="column().length" class="text-center">
                        <p i18n="@@photobooth.noDataFound" class="my-10 text-[var(--mat-sys-outline-variant)]">Không tìm thấy dữ liệu</p>
                    </td>
                </tr>

                <ng-container *dCellDef="'topicName'; let topic">
                    {{ topic.topicName }}
                </ng-container>

                <ng-container *dCellDef="'layoutType'; let topic">
                    <span
                        class="whitespace-nowrap rounded-lg px-2 py-1 text-xs font-medium"
                        [ngClass]="{
                            'bg-blue-50 text-blue-700': topic.layoutType === layout.FourCut,
                            'bg-purple-50 text-purple-700': topic.layoutType === layout.EightCut,
                            'bg-teal-50 text-teal-700': topic.layoutType === layout.MultiCut
                        }"
                    >
                        {{ layoutToText(topic.layoutType) }}
                    </span>
                </ng-container>

                <ng-container *dCellDef="'branchCode'; let topic">
                    {{ topic.branchCode ?? '_' }}
                </ng-container>

                <ng-container *dCellDef="'frameCount'; let topic">
                    {{ topic.frameCount ?? 0 }}
                </ng-container>

                <ng-container *dCellDef="'actions'; let topic">
                    <div class="mt-4 flex justify-start gap-4">

                            <button *authBy="P.TopicWrite"
                                mat-button
                                class="!text-[#003EBE]"
                                (click)="openTopicDialog(topic)"
                            >
                                <mat-icon>edit</mat-icon>
                                <ng-container i18n="@@photobooth.edit">Sửa</ng-container>
                            </button>

                            <button *authBy="P.TopicDelete"
                                mat-button
                                class="!text-red-600"
                                (click)="deleteTopic(topic.topicId, $event)"
                            >
                                <mat-icon>delete</mat-icon>
                                <ng-container i18n="@@photobooth.delete">Xóa</ng-container>
                            </button>

                        </div>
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
                                [class.text-[var(--mat-sys-primary)]]="selectedLayout() !== undefined"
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

                <ng-container *dExpandableRowDef="let topic">
                    <article class="m-3 border border-[var(--mat-sys-outline-variant)] rounded-xl overflow-hidden bg-[var(--mat-sys-surface-container-lowest)]">
                        <mat-tab-group mat-stretch-tabs="false" mat-align-tabs="start">
                            <mat-tab i18n-label="@@photobooth.framesInThisTopic" label="Các Frame thuộc chủ đề">
                                <div class="px-6 py-5">
                                    <frame-tab
                                        [topicId]=topic.topicId
                                    ></frame-tab>
                                </div>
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
export class TopicTable implements AfterViewInit{
    readonly P = Permissions;
    // inject 
    private readonly _topicService = inject(PhototakTopicService);
    private readonly _destroyRef = inject(DestroyRef);
    readonly _dialog = inject(MatDialog);
    private readonly _matPaginator = viewChild.required(MatPaginator);

    // object 
    readonly layout = LayoutType;
    dataSource = new MatTableDataSource<Topic>([]);
    readonly trackByTopic = (_: number, topic: Topic) => topic.topicId ?? '';
    readonly selectedLayout = signal<LayoutType | undefined>(undefined);
    readonly totalCount = signal(0);
    readonly totalPages = signal(0);
    readonly pageIndex = signal(0);
    readonly hasNextPage = computed(() => this.pageIndex() < this.totalPages() - 1);
    readonly hasPreviousPage = computed(() => this.pageIndex() > 0);
    private readonly _matSort = viewChild.required(MatSort);

    readonly _allColumns: DColumn<Topic>[] = [
        { name: 'topicName', header: $localize`:@@photobooth.topic:Chủ đề`, dataAccessor: (row) => row.topicName },
        { name: 'layoutType', header: $localize`:@@photobooth.layout:Bố cục`, dataAccessor: (row) => this.layoutToText(row.layoutType) },
        { name: 'branchCode', header: $localize`:@@photobooth.branch:Chi nhánh`, dataAccessor: (row) => row.branchCode ?? '_' },
        { name: 'createAt', header: $localize`:@@photobooth.createdAt:Ngày tạo`, dataAccessor: (row) => row.createAt },
        { name: 'frameCount', header: $localize`:@@photobooth.frames:Số lượng frame`, dataAccessor: (row) => `${row.frameCount}` },
        { name: 'actions', header: '', dataAccessor: () => '' },
    ];

    private readonly _lockedColumnNames = new Set(['topicName', 'actions']);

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

        this.loadTopics();
    }

    fetchBySort(event: Sort) : void{
        this._topicService.fetchBySort(event.active, event.direction)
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

    loadTopics(): void{
        this._topicService.fetch()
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
                error: (err) => console.error('Error loading topic', err)
            })
    }

    selectLayoutFilter(layout: LayoutType | undefined) : void {
        this.selectedLayout.set(layout);
        if(layout === undefined){
            this._topicService.clearParams(ParamKey.Layout);
        }
        else {
            this._topicService.setParam(ParamKey.Layout, layout);
        }
        this._topicService.setParam(ParamKey.PageIndex, 0);
        this.loadTopics();
    }

    onSearchInput(value: string) : void {
        this._topicService.setParam(ParamKey.Search, value);
        this._topicService.setParam(ParamKey.PageIndex, 0);
        this.loadTopics();
    }
    
    fetchByPage(event: PageEvent) : void {
        this._topicService.fetchByPage(event)
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe({
                next: (result) => {
                    this.dataSource.data = result.data;
                    this.totalCount.set(result.totalCount);
                    this.totalPages.set(result.totalPages);
                    this.pageIndex.set(result.index)
                },
                error: (err) => console.error('Error paging topics', err)
            });
    }

    deleteTopic(id: number, event: Event): void {
        event.stopPropagation;

        this._topicService.deleteTopic(id)
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe({
                next: () => this.loadTopics(),
                error: (err) => console.error('Error deleting topic', err)
            });
    }

    openTopicDialog(source?: Topic): void{
        this._dialog.open(PhototakTopicForm, { data: source})
                    .afterClosed()
                    .pipe(take(1), filter(Boolean))
                    .subscribe(() => this.loadTopics());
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
}