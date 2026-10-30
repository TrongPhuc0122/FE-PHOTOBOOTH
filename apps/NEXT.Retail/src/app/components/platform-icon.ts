import { Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { Platform } from '../models/online-sales/platform';

@Component({
  selector: 'platform-icon',
  imports: [MatIconModule],
  template: `
    @if (['Bán trực tiếp', 'DirectSale'].includes(platform())) {
    <mat-icon
      class="bg-[var(--mat-sys-primary-container)] text-[var(--mat-sys-on-primary-container)] h-6 rounded-md scale-90 me-3"
    >
      store_mall_directory
    </mat-icon>
    } @else {
    <span [class]="logoClass() + ' ' + classList()"></span>
    }
  `,
  styles: [
    `
      :host {
        @apply inline-block h-6;
      }
    `,
  ],
})
export class PlatformIcon {
  platform = input.required<Platform | string>();
  enableLabel = input<boolean>(false);
  classList = input<string>('', { alias: 'class' });

  protected logoClass = computed(() => {
    const platform = (this.platform() || '').toString().toLowerCase();

    return ['tiktok', 'shopee', 'lazada', 'haravan', 'nhanh'].includes(platform)
      ? this.enableLabel()
        ? `logo-labeled-platform logo-labeled-${platform}`
        : `logo-platform logo-${platform}`
      : '';
  });
}
