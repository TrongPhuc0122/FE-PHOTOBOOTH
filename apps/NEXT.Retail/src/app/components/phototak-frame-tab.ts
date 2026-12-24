import { CommonModule } from "@angular/common";
import { AfterViewInit, Component, DestroyRef, inject, Input, signal, viewChild } from "@angular/core";
import { MatPaginator, MatPaginatorModule, PageEvent } from "@angular/material/paginator";
import { MatSort, MatSortModule, Sort } from "@angular/material/sort";
import { DColumn, DTableModule } from "@next.client/d-mat-kit";
import { PhototakFrameService } from "../services/phototak-frame.service";
import { MatTableDataSource } from "@angular/material/table";
import { Frame } from "../models/phototak/frame";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";

@Component({
    selector: 'frame-tab',
    imports: [
        CommonModule,
        DTableModule,
        MatPaginatorModule,
        MatSortModule,
    ],
    template: `
        <d-table
            matSort
            [columns]="columns"
            [dataSource]="dataSource"
        >
            <ng-container *dCellDef="'preview'; let frame">
                <div class="py-3">
                    <div class="relative h-16 w-16 overflow-hidden rounded bg-[#F0F0F0]">
                    <img [src]="frame.background" class="absolute inset-0 h-full w-full object-cover" />
                    <img [src]="frame.subject" class="absolute inset-0 h-full w-full object-cover" />
                    <img [src]="frame.overlay" class="absolute inset-0 h-full w-full object-cover" />
                </div>
                </div>
                
            </ng-container>
            
            <tr *matNoDataRow>
                <td [attr.colspan]="columns.length" class="text-center">
                    <p i18n="@@photobooth.noDataFound" class="my-10 text-[var(--mat-sys-outline-variant)]">Không tìm thấy dữ liệu</p>
                </td>
            </tr>
        </d-table>

        <mat-paginator
            [pageSizeOptions]="[10, 25, 50]"
            (page)="fetchByPage($event)"
        ></mat-paginator>
    `,
})
export class FrameTab implements AfterViewInit{
    @Input({ required: true }) topicId: number;

    // inject 
    private readonly _service = inject(PhototakFrameService);
    private readonly _destroyRef = inject(DestroyRef);
    private readonly _matSort = viewChild.required(MatSort);
    private readonly _matPaginator = viewChild.required(MatPaginator);

    // object
    dataSource = new MatTableDataSource<Frame>([]);
    readonly totalCount = signal(0);
    readonly pageIndex = signal(0);
    private _currentSortBy?: string;
    private _currentSortDirection?: string;

    readonly columns: DColumn<Frame>[] = [
        { name: 'preview', header: $localize`:@@photobooth.image:Ảnh`, dataAccessor: () => '',},
        { name: 'framename', header: 'Frame', dataAccessor: (row) => row.frameName },
        { name: 'branchCode', header: $localize`:@@photobooth.branch:Chi nhánh`, dataAccessor: (row) => row.branchCode ?? '_'},
        { name: 'createAt', header: $localize`:@@photobooth.createdAt:Ngày tạo`, dataAccessor: (row) => row.createdAt ?? row.createAt ?? '-'},
    ];

    ngAfterViewInit(): void {
        this._matSort().sortChange
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((event) => this.fetchBySort(event));
        this.loadFrames();   
    }

    loadFrames(index: number = 0, pageSize: number = 10) : void {
        this._service.getByTopic(
            this.topicId,
            {
                index,
                pageSize,
                sortBy: this._currentSortBy,
                sortDirection: this._currentSortDirection,
            }
        )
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
                error: (err) => console.error('Error loading frames', err)
            });
    }

    fetchByPage(event: PageEvent): void {
        this.loadFrames(event.pageIndex, event.pageSize);
    }

    fetchBySort(event: Sort): void {
        this._currentSortBy = event.direction ? event.active : undefined;
        this._currentSortDirection = event.direction || undefined;
        this.loadFrames(0, this._matPaginator().pageSize);
    }

}