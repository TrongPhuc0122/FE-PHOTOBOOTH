import { Component, DestroyRef, inject, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { SummaryItem } from '@next.client/shared';
import { SummeryService } from '../services/summery.service';

@Component({
  selector: 'app-summary-strip',
  standalone: true,
  imports: [MatIconModule],
  template: `
    <div class="summary-strip">
      @for (item of items; track item.label) {
        <div class="summary-item">
          <span class="summary-icon">
            <mat-icon>{{ item.icon }}</mat-icon>
          </span>

          <div>
            <p class="summary-label">{{ item.label }}</p>
            <p class="summary-value">{{ item.value }}</p>
          </div>
        </div>
      }
    </div>

  `,
  styles: `
    .summary-strip {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 0;
    border: 1px solid var(--mat-sys-outline-variant);
    border-radius: 22px;
    overflow: hidden;
    background: var(--mat-sys-surface);
    }

    .summary-item {
    min-height: 78px;
    padding: 12px 22px;
    display: flex;
    align-items: center;
    gap: 14px;
    }

    .summary-item + .summary-item {
    border-left: 1px solid var(--mat-sys-outline-variant);
    }

    .summary-icon {
    display: grid;
    width: 44px;
    height: 44px;
    flex: 0 0 auto;
    place-items: center;
    border: 1px solid var(--mat-sys-outline-variant);
    border-radius: 999px;
    background: var(--mat-sys-surface-container-low);
    color: var(--mat-sys-primary);
    }

    .summary-icon mat-icon {
    width: 22px;
    height: 22px;
    font-size: 22px;
    line-height: 22px;
    }

    .summary-label {
    color: var(--mat-sys-outline);
    font-size: 12px;
    font-weight: 800;
    letter-spacing: 0.18em;
    line-height: 1.2;
    text-transform: uppercase;
    white-space: nowrap;
    }

    .summary-item > div {
    min-width: 0;
    }

    .summary-value {
    margin-top: 4px;
    color: var(--mat-sys-primary);
    font-size: 24px;
    font-weight: 800;
    line-height: 1;
    white-space: nowrap;
    }`
})
export class SummaryStripComponent {
    private readonly _summeryService = inject(SummeryService);
    private readonly _destroyRef = inject(DestroyRef);

    items: SummaryItem[] = [
      { icon: 'storefront', label: 'Chi nhánh', value: '--' },
      { icon: 'photo_camera', label: 'Booth sẵn sàng', value: '--/--' },
      { icon: 'payments', label: 'Doanh thu tháng', value: '-- vnđ' }, 
      { icon: 'construction', label: 'Cần sửa', value: '--' },
    ];

    ngOnInit() {
      this._summeryService.getSummeryInfor().subscribe({
        next: (data) => {
          this.items[0].value = `${data.branch}`;
          this.items[1].value = `${data.activeBooth}/${data.booth}`;
          this.items[2].value = `${data.revenue.toLocaleString('vi-VN')} vnđ`;
          this.items[3].value = `${data.errorBooth}`;
        },
        error: (err) => {
          console.error('Lỗi gọi api/Summery', err);
          
        }
      });
    }
}