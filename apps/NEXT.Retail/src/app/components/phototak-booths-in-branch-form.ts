import { Component, DestroyRef, inject, input, OnInit, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatTableDataSource } from '@angular/material/table';
import { DColumn, DTableModule } from '@next.client/d-mat-kit';
import { Booth } from '../models/phototak/booth';
import { environment } from '../../environments/environment';
import { Status } from '@next.client/shared';
import { CommonModule } from '@angular/common';

interface RawPagedResult<T> {
    items: T[];
    totalCount: number;
    index: number;
    pageSize: number;
    totalPages: number;
    hasPreviousPage: boolean;
    hasNextPage: boolean;
}

@Component({
    selector: 'booths-in-branch-table',
    imports: [
        CommonModule,
        DTableModule, 
        MatPaginatorModule
    ],
    template: `
        <section class="relative border-t border-b border-[var(--mat-sys-surface-container-high)]">
            <d-table
                [columns]="columns"
                [dataSource]="dataSource"
                [trackBy]="trackByBooth"
            >
                <tr *matNoDataRow>
                    <td [attr.colspan]="columns.length" class="text-center">
                        <p class="my-10 text-[var(--mat-sys-outline-variant)]">
                            @if (loading()) {
                                <ng-container i18n="@@photobooth.loading">Đang tải...</ng-container>
                            } @else {
                                <ng-container i18n="@@photobooth.noDataFound">Không tìm thấy dữ liệu</ng-container>
                            }
                        </p>
                    </td>
                </tr>

                <ng-container *dCellDef="'boothName'; let booth">
                    {{ booth.infor.boothName }}
                </ng-container>

                <ng-container *dCellDef="'monthlyRevenue'; let booth">
                    {{ (booth.monthlyRevenue ?? 0) | currency : 'VND' : 'symbol' : '1.0-0' }}
                </ng-container>

                <ng-container *dCellDef="'boothIp'; let booth">
                    {{ booth.boothIp }}
                </ng-container>

                <ng-container *dCellDef="'status'; let booth">
                    <span
                        class="whitespace-nowrap rounded-lg px-2 py-1 text-xs font-medium"
                        [ngClass]="{
                            'bg-green-50 text-green-700': (booth.status ?? Status.OFFLINE) === Status.ONLINE,
                            'bg-red-50 text-red-700': (booth.status ?? Status.OFFLINE) === Status.ERROR,
                            'bg-amber-50 text-amber-700': (booth.status ?? Status.OFFLINE) === Status.OFFLINE
                        }"
                    >
                        {{ statusToText(booth.status ?? Status.OFFLINE) }}
                    </span>
                </ng-container>
            </d-table>
        </section>

        <mat-paginator
            class="max-sm:mt-2"
            [length]="totalCount()"
            [pageIndex]="pageIndex()"
            [pageSize]="pageSize()"
            [pageSizeOptions]="[5, 10, 25, 50]"
            (page)="fetchByPage($event)"
        ></mat-paginator>
    `,
})
export class BoothsInBranchTable implements OnInit {
    branchId = input.required<number>();

    private readonly _http = inject(HttpClient);
    private readonly _destroyRef = inject(DestroyRef);

    private readonly _boothsUrl = `${environment.apiUrl}/api/Booths`;

    readonly columns: DColumn<Booth>[] = [
        { name: 'boothName', header: 'Booth' },
        { name: 'monthlyRevenue', header: $localize`:@@photobooth.monthlyRevenue:Doanh thu tháng`},
        { name: 'boothIp', header: 'IP' },
        { name: 'status', header: $localize`:@@photobooth.status:Trạng thái` },
    ];

    readonly trackByBooth = (_: number, booth: Booth) => booth.infor.boothId;
    readonly Status = Status;
    dataSource = new MatTableDataSource<Booth>([]);
    readonly loading = signal(false);
    readonly totalCount = signal(0);
    readonly pageIndex = signal(0);
    readonly pageSize = signal(10);

    ngOnInit(): void {
        this.loadPage(0, this.pageSize());
    }

    fetchByPage(event: PageEvent): void {
        this.loadPage(event.pageIndex, event.pageSize);
    }

    private loadPage(index: number, pageSize: number): void {
        this.loading.set(true);

        const params = new HttpParams()
            .set('BranchId', this.branchId())
            .set('Index', index)
            .set('PageSize', pageSize);

        this._http.get<RawPagedResult<Booth>>(this._boothsUrl, { params })
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe({
                next: (result) => {
                    this.dataSource.data = result.items;
                    this.totalCount.set(result.totalCount);
                    this.pageIndex.set(result.index);
                    this.pageSize.set(result.pageSize);
                    this.loading.set(false);
                },
                error: (err) => {
                    console.error('Error loading booths for branch', err);
                    this.loading.set(false);
                },
            });
    }

    statusToText(status: Status): string {
        switch (status) {
            case Status.ERROR: return $localize`:@@photobooth.error:Lỗi`;
            case Status.OFFLINE: return $localize`:@@photobooth.inactive:Tạm ngưng`;
            case Status.ONLINE: return $localize`:@@photobooth.active:Hoạt động`;
            default: return 'Undefined';
        }
    }
}