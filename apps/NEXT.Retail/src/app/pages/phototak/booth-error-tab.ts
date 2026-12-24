import { AuthorizeDirective } from '@next.client/shared';
import { Permissions } from '../../utils/permissions';
import { AfterViewInit, Component, DestroyRef, inject, Input, signal, viewChild } from "@angular/core";
import { PhototakBoothService } from "../../services/phototak-booth.service";
import { MatTableDataSource } from "@angular/material/table";
import { BoothError } from "../../models/phototak/booth";
import { MatPaginator, MatPaginatorModule, PageEvent } from "@angular/material/paginator";
import { MatSort, MatSortModule, Sort } from "@angular/material/sort";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { DColumn, DTableModule } from "@next.client/d-mat-kit";
import { ServerDatePipe } from '../../utils/server-date';
import { CommonModule } from "@angular/common";
import { HttpContext, HttpErrorResponse } from "@angular/common/http";
import { MatButtonModule } from "@angular/material/button";
import { MatIconModule } from "@angular/material/icon";
import { MatTooltipModule } from "@angular/material/tooltip";
import { ENABLE_ALERT, ENABLE_ERROR_ALERT } from "@next.client/shared";

@Component({
    selector: 'booth-error-tab',
    imports: [
        AuthorizeDirective,
        ServerDatePipe,
        CommonModule,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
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
                    <p i18n="@@photobooth.noDataFound" class="my-10 text-[var(--mat-sys-outline-variant)]">Không tìm thấy dữ liệu</p>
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
                    class="whitespace-nowrap rounded-lg px-2 py-1 text-xs font-medium"
                    [ngClass]="error.isFixed
                        ? 'bg-green-50 text-green-700'
                        : 'bg-red-50 text-red-700'"
                >
                    @if (error.isFixed) {
                      <ng-container i18n="@@photobooth.resolved">Đã xử lý</ng-container>
                    } @else {
                      <ng-container i18n="@@photobooth.unresolved">Chưa xử lý</ng-container>
                    }
                </span>
            </ng-container>

            <ng-container *dCellDef="'actions'; let error">
                @if (!error.isFixed) {
                    <button *authBy="P.BoothMaintain"
                        mat-icon-button
                        class="!text-green-700"
                        i18n-matTooltip="@@photobooth.markAsResolved" matTooltip="Đánh dấu đã xử lý"
                        [disabled]="fixingId() === error.errorId"
                        (click)="fix(error)"
                    >
                        <mat-icon>task_alt</mat-icon>
                    </button>
                }
            </ng-container>

            <ng-container *dCellDef="'createAt'; let error">
                {{ error.createAt | serverDate }}
            </ng-container>
        </d-table>

        <mat-paginator
            [pageSizeOptions]="[10, 25, 50]"
            (page)="fetchByPage($event)"
        ></mat-paginator>
    `,
})
export class BoothErrorTab implements AfterViewInit{
    readonly P = Permissions;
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
    readonly fixingId = signal<number | null>(null);
    private _currentSortBy?: string;
    private _currentSortDirection?: string;

    readonly columns: DColumn<BoothError>[] = [
        { name: 'errorCode', header: $localize`:@@photobooth.errorCode:Mã lỗi`, dataAccessor: (row) => row.errorCode ?? '-' },
        { name: 'cause', header: $localize`:@@photobooth.cause:Nguyên nhân`, dataAccessor: (row) => row.cause ?? '-' },
        { name: 'solution', header: $localize`:@@photobooth.solution:Giải pháp`, dataAccessor: (row) => row.solution ?? '-' },
        { name: 'resolvedBy', header: $localize`:@@photobooth.resolvedBy:Người xử lý`, dataAccessor: (row) => row.resolvedBy ?? '-' },
        { name: 'isFixed', header: $localize`:@@photobooth.status:Trạng thái`, dataAccessor: (row) => row.isFixed ? $localize`:@@photobooth.resolved:Đã xử lý` : $localize`:@@photobooth.unresolved:Chưa xử lý` },
        { name: 'createAt', header: $localize`:@@photobooth.time:Thời gian`, dataAccessor: (row) => row.createAt ?? '-' },
        { name: 'actions', header: '' },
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

    /** PUT /api/Booths/error/fix — backend xác định lỗi theo nguyên nhân (cause). */
    fix(error: BoothError): void {
        if (!confirm($localize`:@@photobooth.markErrorAsResolved:Đánh dấu lỗi "${error.cause}:cause:" là đã xử lý?`)) return;
        this.fixingId.set(error.errorId);
        this._service
            .fixError(this.boothId, error.cause, new HttpContext().set(ENABLE_ALERT, true).set(ENABLE_ERROR_ALERT, true))
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe({
                next: () => {
                    this.fixingId.set(null);
                    this.loadErrors(this._matPaginator().pageIndex, this._matPaginator().pageSize);
                },
                error: (_: HttpErrorResponse) => this.fixingId.set(null),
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