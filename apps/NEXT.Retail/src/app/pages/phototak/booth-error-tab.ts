import { AfterViewInit, Component, DestroyRef, inject, Input, signal, viewChild } from "@angular/core";
import { PhototakBoothService } from "../../services/phototak-booth.service";
import { MatTableDataSource } from "@angular/material/table";
import { BoothError } from "../../models/phototak/booth";
import { MatPaginator, MatPaginatorModule, PageEvent } from "@angular/material/paginator";
import { MatSort, MatSortModule, Sort } from "@angular/material/sort";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { DColumn, DTableModule } from "@next.client/d-mat-kit";
import { CommonModule } from "@angular/common";

@Component({
    selector: 'booth-error-tab',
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
            <tr *matNoDataRow>
                <td [attr.colspan]="columns.length" class="text-center">
                    <p class="my-10 text-[var(--mat-sys-outline-variant)]">Không tìm thấy dữ liệu</p>
                </td>
            </tr>

            <ng-container *dCellDef="'errorCode'; let error">
                {{ error.errorCode ?? '-' }}
            </ng-container>

            <ng-container *dCellDef="'cause'; let error">
                {{ error.cause ?? '-' }}
            </ng-container>

            <ng-container *dCellDef="'solution'; let error">
                {{ error.solution ?? '-' }}
            </ng-container>

            <ng-container *dCellDef="'resolvedBy'; let error">
                {{ error.resolvedBy ?? '-' }}
            </ng-container>

            <ng-container *dCellDef="'isFixed'; let error">
                <span
                    class="rounded-lg px-2 py-1 text-xs font-medium"
                    [ngClass]="error.isFixed
                        ? 'bg-green-50 text-green-700'
                        : 'bg-red-50 text-red-700'"
                >
                    {{ error.isFixed ? 'Đã xử lý' : 'Chưa xử lý' }}
                </span>
            </ng-container>

            <ng-container *dCellDef="'createAt'; let error">
                {{ error.createAt ? (error.createAt | date:'dd/MM/yyyy HH:mm') : '-' }}
            </ng-container>
        </d-table>

        <mat-paginator
            [pageSizeOptions]="[10, 25, 50]"
            (page)="fetchByPage($event)"
        ></mat-paginator>
    `,
})
export class BoothErrorTab implements AfterViewInit{
    @Input({ required: true }) boothId: string;
    // inject 
    private readonly _service = inject(PhototakBoothService);
    private readonly _destroyRef = inject(DestroyRef);
    private readonly _matSort = viewChild.required(MatSort);
    private readonly _matPaginator = viewChild.required(MatPaginator);
    
    // object 
    dataSource = new MatTableDataSource<BoothError>([]);
    readonly totalCount = signal(0);
    readonly pageIndex = signal(0);
    private _currentSortBy?: string;
    private _currentSortDirection?: string;

    readonly columns: DColumn<BoothError>[] = [
        { name: 'errorCode', header: 'Mã lỗi', dataAccessor: (row) => row.errorCode ?? '-' },
        { name: 'cause', header: 'Nguyên nhân', dataAccessor: (row) => row.cause ?? '-' },
        { name: 'solution', header: 'Giải pháp', dataAccessor: (row) => row.solution ?? '-' },
        { name: 'resolvedBy', header: 'Người xử lý', dataAccessor: (row) => row.resolvedBy ?? '-' },
        { name: 'isFixed', header: 'Trạng thái', dataAccessor: (row) => row.isFixed ? 'Đã xử lý' : 'Chưa xử lý' },
        { name: 'createAt', header: 'Thời gian', dataAccessor: (row) => row.createAt ?? '-' },
    ];

    ngAfterViewInit(): void {
        this._matSort().sortChange
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((event) => this.fetchBySort(event));
        this.loadErrors();
    }

    loadErrors(index: number = 0, pageSize: number = 10): void {
        this._service.getErrors(
            this.boothId,
            {
                index,
                pageSize,
                sortBy: this._currentSortBy,
                sortDirection: this._currentSortDirection,
            },
            false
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
                error: (err) => console.error('Error loading errors', err),
            });
    }

    fetchByPage(event: PageEvent): void {
        this.loadErrors(event.pageIndex, event.pageSize);
    }

    fetchBySort(event: Sort): void {
        this._currentSortBy = event.direction ? event.active : undefined;
        this._currentSortDirection = event.direction || undefined;
        this.loadErrors(0, this._matPaginator().pageSize);
    }
}