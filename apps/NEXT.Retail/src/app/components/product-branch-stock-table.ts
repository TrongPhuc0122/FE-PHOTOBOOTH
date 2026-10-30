import { Component, inject, input, signal } from '@angular/core';
import { ProductService } from '../services/product.service';
import { HttpContext } from '@angular/common/http';
import { ProductBranchStock } from '../models/product/product-branch-stock';
import { SKIP_LOADING } from '@next/d-mat-component';
import { DColumn, DTableModule } from '@next.client/d-mat-kit';
import { LoadingStatus } from '@next.client/shared';
import { MatTableDataSource } from '@angular/material/table';

@Component({
  selector: 'product-branch-stock-table',
  imports: [DTableModule],
  template: `
    <d-table [columns]="columns()" [dataSource]="dataSource">
      <tr *matNoDataRow>
        <td [attr.colspan]="columns().length" class="text-center">
          <p class="my-10 text-[var(--mat-sys-outline-variant)]">
            @if (status() === 'loading') {
            <span i18n="@@shared.message.loading">Đang tải...</span>
            }
          </p>
        </td>
      </tr>
    </d-table>
  `,
  styles: [
    `
      :host {
        @apply rounded-xl overflow-hidden border border-[var(--mat-sys-outline-variant)];
      }
    `,
  ],
})
export class ProductBranchStockTable {
  id = input.required<number>();

  private readonly _service = inject(ProductService);

  columns = signal<DColumn<ProductBranchStock>[]>([
    {
      name: 'branchName',
      header: $localize`:@@shared.label.branch:Chi nhánh`,
    },
    {
      name: 'quantity',
      header: $localize`:@@shared.label.stock:Tồn kho`,
    },
  ]);

  dataSource = new MatTableDataSource<ProductBranchStock>([]);

  status = signal<LoadingStatus>('idle');

  ngAfterViewInit(): void {
    this.status.set('loading');

    this._service
      .fetchBranchStockById(
        this.id(),
        new HttpContext().set(SKIP_LOADING, true)
      )
      .subscribe({
        next: (response) => {
          this.dataSource.data = response;
        },
        error: () => this.status.set('loaded'),
      });
  }
}
