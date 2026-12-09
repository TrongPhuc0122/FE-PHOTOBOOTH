import { ChangeDetectionStrategy, Component, DestroyRef, inject, input, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpContext } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Subject, switchMap, catchError, of, tap } from 'rxjs';
import { ENABLE_ERROR_ALERT, PageResult } from '@next.client/shared';
import { SKIP_LOADING } from '@next/d-mat-component';
import { PhototakBoothService } from '../../services/phototak-booth.service';
import { SettingHistory } from '../../models/phototak/setting.-history';
import { BoothSettingView, diffSettingPaths } from './booth-setting-view';

type HistoryRow = { item: SettingHistory; previous: SettingHistory | null; changes: number };

/** Tab "Lịch sử cấu hình": các lần booth thay đổi cấu hình, kèm so sánh với lần trước. */
@Component({
  selector: 'booth-setting-history-tab',
  imports: [
    CommonModule,
    MatExpansionModule,
    MatIconModule,
    MatPaginatorModule,
    MatProgressBarModule,
    BoothSettingView,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (status() === 'loading') {
      <mat-progress-bar mode="indeterminate"></mat-progress-bar>
    }

    @if (status() === 'error') {
      <p class="my-10 text-center text-[var(--mat-sys-error)]">Không tải được lịch sử cấu hình.</p>
    } @else if (status() === 'loaded' && !rows().length) {
      <p class="my-10 text-center text-[var(--mat-sys-outline-variant)]">Chưa có lịch sử cấu hình</p>
    }

    <mat-accordion class="block py-3" multi>
      @for (row of rows(); track row.item.settingId + '-' + row.item.updatedAt) {
        <mat-expansion-panel>
          <mat-expansion-panel-header>
            <mat-panel-title class="!grow-0 whitespace-nowrap">
              {{ row.item.updatedAt | date: 'dd/MM/yyyy HH:mm:ss' }}
            </mat-panel-title>
            <mat-panel-description class="justify-end">
              @if (!row.previous) {
                <span class="text-xs">Bản sớm nhất trên trang này</span>
              } @else if (row.changes) {
                <span class="rounded-lg bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">
                  {{ row.changes }} thay đổi
                </span>
              } @else {
                <span class="text-xs">Không đổi</span>
              }
            </mat-panel-description>
          </mat-expansion-panel-header>
          <ng-template matExpansionPanelContent>
            <booth-setting-view [setting]="row.item" [previous]="row.previous"></booth-setting-view>
          </ng-template>
        </mat-expansion-panel>
      }
    </mat-accordion>

    <mat-paginator
      [length]="totalCount()"
      [pageIndex]="pageIndex()"
      [pageSize]="pageSize()"
      [pageSizeOptions]="[10, 25, 50]"
      (page)="onPage($event)"
    ></mat-paginator>
  `,
})
export class BoothSettingHistoryTab implements OnInit {
  readonly boothId = input.required<string>();

  private readonly _service = inject(PhototakBoothService);
  private readonly _destroyRef = inject(DestroyRef);
  private readonly _page$ = new Subject<{ index: number; pageSize: number }>();

  readonly rows = signal<HistoryRow[]>([]);
  readonly totalCount = signal(0);
  readonly pageIndex = signal(0);
  readonly pageSize = signal(10);
  readonly status = signal<'loading' | 'loaded' | 'error'>('loading');

  ngOnInit(): void {
    this._page$
      .pipe(
        tap(() => this.status.set('loading')),
        // switchMap: đổi trang nhanh thì bỏ response cũ, không để trang cũ ghi đè trang mới
        switchMap(({ index, pageSize }) =>
          this._service
            .getSettingHistory(
              this.boothId(),
              { index, pageSize, sortBy: 'updatedAt', sortDirection: 'desc' },
              new HttpContext().set(SKIP_LOADING, true).set(ENABLE_ERROR_ALERT, false)
            )
            .pipe(catchError(() => of(null)))
        ),
        takeUntilDestroyed(this._destroyRef)
      )
      .subscribe((result) => this.apply(result));

    this._page$.next({ index: 0, pageSize: this.pageSize() });
  }

  onPage(event: PageEvent): void {
    this.pageSize.set(event.pageSize);
    this._page$.next({ index: event.pageIndex, pageSize: event.pageSize });
  }

  private apply(result: PageResult<SettingHistory> | null): void {
    if (!result) {
      this.rows.set([]);
      this.status.set('error');
      return;
    }

    const items = [...(result.data ?? [])].sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );

    this.rows.set(
      items.map((item, i) => {
        const previous = items[i + 1] ?? null;
        return { item, previous, changes: diffSettingPaths(item, previous).size };
      })
    );
    this.totalCount.set(result.totalCount ?? 0);
    this.pageIndex.set(result.index ?? 0);
    this.status.set('loaded');
  }
}
