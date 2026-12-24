import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpContext, HttpErrorResponse } from '@angular/common/http';
import { MatButtonModule } from '@angular/material/button';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { ENABLE_ERROR_ALERT, SpinnerComponent } from '@next.client/shared';
import { PhototakSettingService } from '../../services/phototak-setting.service';
import { SettingRecord } from '../../models/phototak/setting';
import { BoothSettingView, diffSettingPaths } from './booth-setting-view';
import { parseServerDate } from '../../utils/server-date';

/**
 * Lịch sử các bản cấu hình đã đẩy xuống booth (GET /api/Setting).
 * Mỗi bản được so với bản liền trước để tô sáng thay đổi.
 */
@Component({
  selector: 'setting-history-table',
  imports: [MatButtonModule, MatExpansionModule, MatIconModule, MatPaginatorModule, SpinnerComponent, BoothSettingView],
  template: `
    <section class="mb-2 flex items-center justify-between gap-2">
      <p i18n="@@photobooth.configurationVersionsNewestFirst" class="m-0 text-sm text-[var(--mat-sys-on-surface-variant)]">{{ records().length }} bản cấu hình · mới nhất ở trên</p>
      <button mat-stroked-button (click)="load()" [disabled]="loading()">
        <mat-icon>refresh</mat-icon>
        <ng-container i18n="@@photobooth.reload">Tải lại</ng-container>
      </button>
    </section>

    @if (errorMessage()) {
      <p class="mb-2 rounded-lg bg-[var(--mat-sys-error-container)] px-4 py-3 text-sm text-[var(--mat-sys-on-error-container)]">
        {{ errorMessage() }}
      </p>
    }

    <section class="relative min-h-24">
      <spinner [hidden]="!loading()"></spinner>

      @if (!loading() && !errorMessage() && records().length === 0) {
        <p i18n="@@photobooth.noConfigurationVersionsYet" class="my-10 text-center text-[var(--mat-sys-outline-variant)]">Chưa có bản cấu hình nào</p>
      }

      <mat-accordion multi>
        @for (item of pageItems(); track item.record.settingId) {
          <mat-expansion-panel [expanded]="$first && pageIndex() === 0">
            <mat-expansion-panel-header>
              <mat-panel-title class="!flex !items-center !gap-2">
                <span class="font-semibold">#{{ item.record.settingId }}</span>
                @if (item.isLatest) {
                  <span i18n="@@photobooth.latest" class="whitespace-nowrap rounded-lg bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700">Mới nhất</span>
                }
              </mat-panel-title>
              <mat-panel-description class="!justify-between">
                <span>{{ item.record.settingTime || item.record.updateAt || '-' }}</span>
                <span class="text-xs">
                  @if (item.previous) {
                    <ng-container i18n="@@photobooth.changed">{{ item.changedCount }} thay đổi</ng-container>
                  } @else {
                    <ng-container i18n="@@photobooth.firstVersion">Bản đầu tiên</ng-container>
                  }
                </span>
              </mat-panel-description>
            </mat-expansion-panel-header>

            <ng-template matExpansionPanelContent>
              <booth-setting-view [setting]="item.record" [previous]="item.previous"></booth-setting-view>
            </ng-template>
          </mat-expansion-panel>
        }
      </mat-accordion>
    </section>

    <mat-paginator
      [length]="records().length"
      [pageIndex]="pageIndex()"
      [pageSize]="pageSize()"
      [pageSizeOptions]="[10, 25, 50]"
      (page)="onPage($event)"
    ></mat-paginator>
  `,
})
export class SettingHistoryTable implements OnInit {
  private readonly _service = inject(PhototakSettingService);
  private readonly _destroyRef = inject(DestroyRef);

  readonly records = signal<SettingRecord[]>([]);
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly pageIndex = signal(0);
  readonly pageSize = signal(10);

  /** Sắp mới → cũ; kèm bản liền trước (cũ hơn) để so sánh. Backend không phân trang nên phân trang ở FE. */
  private readonly _items = computed(() => {
    const sorted = [...this.records()].sort((a, b) => sortKey(b) - sortKey(a));
    return sorted.map((record, i) => {
      const previous = sorted[i + 1] ?? null;
      return {
        record,
        previous,
        isLatest: i === 0,
        changedCount: previous ? diffSettingPaths(record, previous).size : 0,
      };
    });
  });

  readonly pageItems = computed(() => {
    const start = this.pageIndex() * this.pageSize();
    return this._items().slice(start, start + this.pageSize());
  });

  ngOnInit(): void {
    this.load();
  }

  onPage(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
  }

  load(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this._service
      .getAll(new HttpContext().set(ENABLE_ERROR_ALERT, false))
      .pipe(takeUntilDestroyed(this._destroyRef))
      .subscribe({
        next: (records) => {
          this.records.set(records ?? []);
          this.pageIndex.set(0);
          this.loading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.records.set([]);
          this.loading.set(false);
          if (error.status !== 404)
            this.errorMessage.set(
              error.status === 0 ? $localize`:@@photobooth.couldNotConnectToTheServer:Không kết nối được máy chủ.` : error.error?.message || $localize`:@@photobooth.couldNotLoadTheConfigurationHistory:Không tải được lịch sử cấu hình.`
            );
        },
      });
  }
}

function sortKey(record: SettingRecord): number {
  return parseServerDate(record.settingTime ?? record.updateAt)?.getTime() ?? record.settingId;
}
