import { ChangeDetectionStrategy, Component, DestroyRef, inject, input, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpContext, HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { ENABLE_ERROR_ALERT } from '@next.client/shared';
import { SKIP_LOADING } from '@next/d-mat-component';
import { PhototakBoothService } from '../../services/phototak-booth.service';
import { BoothSetting } from '../../models/phototak/booth-setting';
import { BoothSettingView } from './booth-setting-view';

/** Tab "Cấu hình": cấu hình hiện tại mà booth đã báo cáo lên server. */
@Component({
  selector: 'booth-setting-tab',
  imports: [CommonModule, MatButtonModule, MatIconModule, MatProgressBarModule, BoothSettingView],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (status() === 'loading') {
      <mat-progress-bar mode="indeterminate"></mat-progress-bar>
    }

    <div class="flex flex-wrap items-center justify-between gap-2 py-3">
      <p class="m-0 text-sm text-[var(--mat-sys-on-surface-variant)]">
        @if (setting(); as s) {
          Cập nhật lần cuối: <b>{{ s.updatedAt | date: 'dd/MM/yyyy HH:mm:ss' }}</b>
        } @else if (status() === 'empty') {
          Booth chưa báo cáo cấu hình nào.
        } @else if (status() === 'error') {
          Không tải được cấu hình của booth.
        }
      </p>
      <button mat-button type="button" (click)="load()" [disabled]="status() === 'loading'">
        <mat-icon>refresh</mat-icon>
        Tải lại
      </button>
    </div>

    @if (setting(); as s) {
      <booth-setting-view [setting]="s"></booth-setting-view>
    }
  `,
})
export class BoothSettingTab implements OnInit {
  readonly boothId = input.required<string>();

  private readonly _service = inject(PhototakBoothService);
  private readonly _destroyRef = inject(DestroyRef);

  readonly setting = signal<BoothSetting | null>(null);
  readonly status = signal<'loading' | 'loaded' | 'empty' | 'error'>('loading');

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.status.set('loading');
    this._service
      .getSetting(
        this.boothId(),
        new HttpContext().set(SKIP_LOADING, true).set(ENABLE_ERROR_ALERT, false)
      )
      .pipe(takeUntilDestroyed(this._destroyRef))
      .subscribe({
        next: (setting) => {
          this.setting.set(setting ?? null);
          this.status.set(setting ? 'loaded' : 'empty');
        },
        error: (error: HttpErrorResponse) => {
          this.setting.set(null);
          this.status.set(error.status === 404 ? 'empty' : 'error');
        },
      });
  }
}
