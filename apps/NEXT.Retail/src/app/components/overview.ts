import { Component, inject, signal } from '@angular/core';
import { ReportService } from '../services/report.service';
import { AuthService } from '../services/auth.service';
import { IOption, LoadingStatus, SidenavService } from '@next.client/shared';
import {
  DashboardSection,
  DashboardService,
} from '../services/dashboard.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, interval } from 'rxjs';
import { SalesReport } from '../models/home/sales-report';
import { HttpContext } from '@angular/common/http';
import {
  CountUpDirective,
  SelectModule,
  SKIP_LOADING,
} from '@next/d-mat-component';
import { DNotification, DNotificationType } from '@next.client/d-mat-kit';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { Router } from '@angular/router';
import { MatSelectModule } from '@angular/material/select';
import { SelectOptions } from '../utils/select-options';

enum SalesReportItemType {
  Invoice = 1,
  Inventory = 2,
  CustomerReceivables = 3,
  SupplierPayables = 4,
}

class SalesReportItem {
  type: SalesReportItemType;
  count?: number;
  amount: number;

  get icon() {
    switch (this.type) {
      case SalesReportItemType.Invoice:
        return 'attach_money';
      case SalesReportItemType.Inventory:
        return 'layers';
      case SalesReportItemType.CustomerReceivables:
        return 'person_outline';
      case SalesReportItemType.SupplierPayables:
        return 'person';
    }
  }

  get unit() {
    switch (this.type) {
      case SalesReportItemType.Invoice:
        return $localize`:@@shared.text.invoice:hóa đơn`;
      case SalesReportItemType.Inventory:
        return $localize`:@@shared.text.product:sản phẩm`;
      default:
        return undefined;
    }
  }

  get description() {
    switch (this.type) {
      case SalesReportItemType.Invoice:
        return $localize`:@@shared.label.revenue:Doanh thu`;
      case SalesReportItemType.Inventory:
        return $localize`:@@dashboard.label.stock:Hàng tồn kho`;
      case SalesReportItemType.CustomerReceivables:
        return $localize`:@@dashboard.label.customerDebt:Nợ cần thu khách hàng`;
      case SalesReportItemType.SupplierPayables:
        return $localize`:@@dashboard.label.supplierDebt:Nợ phải trả NCC`;
    }
  }

  constructor(type: SalesReportItemType, data?: SalesReport) {
    this.type = type;
    switch (type) {
      case SalesReportItemType.Invoice:
        this.count = data?.totalInvoice;
        this.amount = data?.revenue || 0;
        break;
      case SalesReportItemType.Inventory:
        this.count = data?.inventory;
        this.amount = data?.productCost || 0;
        break;
      case SalesReportItemType.CustomerReceivables:
        this.amount = data?.totalCustomerDebt || 0;
        break;
      case SalesReportItemType.SupplierPayables:
        this.amount = data?.totalSupplierDebt || 0;
        break;
    }
  }
}

@Component({
  selector: 'overview',
  imports: [
    MatProgressSpinner,
    MatIconButton,
    MatIcon,
    CountUpDirective,
    SelectModule,
    MatSelectModule,
  ],
  template: `
    @if (status() === 'loading') {
    <div
      class="absolute inset-0 grid place-items-center z-10 rounded-b-2xl rounded-t-3xl"
    >
      <mat-spinner [diameter]="40"></mat-spinner>
    </div>
    }

    <h3 class="text-lg font-medium max-sm:text-sm ps-5 mt-3 mb-1">
      <span i18n="@@sales.title" class="mr-1">KẾT QUẢ BÁN HÀNG HÔM NAY</span>

      <mat-select
        d-select
        filterKey="text"
        validatorKey="value"
        [options]="selectOptions.branch"
        [value]="branchSelectValue()"
        (valueChange)="branchSelectValue.set($event); fetchData()"
        (optionsUpdated)="branchOptions.set($event)"
        i18n-placeholder="@@shared.placeholder.allBranches"
        placeholder="Tất cả chi nhánh"
        class="mat-select-native"
      >
        <mat-option>
          <d-select-search-input
            i18n-placeholder="@@shared.placeholder.search"
            placeholder="Tìm kiếm"
            clearTriggerVisibleOn="option-selected"
            (clear)="branchSelectValue.set(null); fetchData()"
          >
            <mat-icon dSelectClear class="scale-75 !mr-0">clear</mat-icon>
            <!--prettier-ignore-->
            <div
              dSelectNotFound
              class="ps-4 my-2 text-[var(--mat-sys-outline)]"
              i18n="@@shared.message.noEntriesFound"
              >Không tìm thấy dữ liệu</div>
          </d-select-search-input>
        </mat-option>

        @for(option of branchOptions(); track option.value) {
        <mat-option [value]="option">{{ option.text }}</mat-option>
        }
      </mat-select>
    </h3>

    <div
      class="flex-1 grid gap-3"
      [class]="
        isTwoNavActive()
          ? 'lg:grid-cols-2 2xl:grid-cols-1 '
          : 'md:grid-cols-2 lg:grid-cols-1'
      "
    >
      <!--prettier-ignore-->
      @let bgColorClass = ['!bg-blue-300/20', '!bg-emerald-300/20', '!bg-fuchsia-300/20', '!bg-orange-300/20'];
      @let buttonColorClass = ['!bg-blue-500/10', '!bg-emerald-500/10', '!bg-fuchsia-500/10', '!bg-orange-500/10'];
      @let textColorClass = ['text-[--mat-sys-primary]', 'text-emerald-500', 'text-fuchsia-500', 'text-orange-500'];
      <!--prettier-ignore-->
      @for (item of salesReportItems(); track $index) {
      <div
        class="grid grid-cols-[60px_1fr] items-center gap-y-1 max-sm:py-3 p-4 rounded-2xl text-[var(--mat-sys-outline)]"
        [class]="[bgColorClass[$index]]"
      >
        <button
          mat-icon-button
          class="row-span-3 !bg-blue-500/10"
          [class]="buttonColorClass[$index]"
          (click)="navigateByItem(item)"
        >
          <mat-icon [class]="textColorClass[$index]">{{ item.icon }} </mat-icon>
        </button>

        @if (item.count && item.unit) {
        <p>
          <span class="me-1" [countUp]="item.count"></span>
          <span>{{ item.unit }}</span>
        </p>
        }

        <p
          class="font-medium text-2xl sm:text-3xl"
          [class]="[textColorClass[$index]]"
        >
          <span [countUp]="item.amount"></span>
        </p>

        <p>{{ item.description }}</p>
      </div>
      }
    </div>
  `,
  styles: [
    `
      :host {
        @apply relative h-full flex flex-col gap-3 bg-[var(--mat-sys-surface-container-low)] rounded-3xl;
      }
    `,
  ],
})
export class Overview {
  private _reportService = inject(ReportService);
  private _userPermissions = inject(AuthService).permissions;
  private _notification = inject(DNotification);
  private _dashboardService = inject(DashboardService);
  private _router = inject(Router);
  readonly selectOptions = inject(SelectOptions);

  isTwoNavActive = inject(SidenavService).isTwoNavActive;

  status = signal<LoadingStatus>('idle');

  salesReportItems = signal<SalesReportItem[]>(
    Object.values(SalesReportItemType)
      .filter((value) => typeof value === 'number')
      .map((type) => new SalesReportItem(type))
  );

  branchOptions = signal<IOption[]>([]);

  branchSelectValue = signal<IOption | null>(null);

  constructor() {
    this.fetchData();

    this.configureSilentRefresh();
  }

  fetchData(options: { withLoading: boolean } = { withLoading: true }): void {
    if (this._userPermissions()?.includes('GetOverviewReport')) {
      options.withLoading && this.status.set('loading');

      this._reportService
        .fetchOverview(
          this.branchSelectValue()?.value,
          new HttpContext().set(SKIP_LOADING, true)
        )
        .pipe(finalize(() => this.status.set('loaded')))
        .subscribe({
          error: (_) =>
            this._notification.toast({
              type: DNotificationType.Error,
              message: $localize`:@@overview.message.error:Lỗi khi truy xuất dữ liệu bán hàng hôm nay`,
            }),
          next: (response) =>
            this.salesReportItems.set(
              Object.values(SalesReportItemType)
                .filter((value) => typeof value === 'number')
                .map((type) => new SalesReportItem(type, response))
            ),
        });
    }
  }

  navigateByItem(item: SalesReportItem) {
    switch (item.type) {
      case SalesReportItemType.Invoice:
        return this._dashboardService.navigateToSection(
          DashboardSection.RevenueChart
        );
      case SalesReportItemType.Inventory:
        return this._router.navigate(['/report', 'inventory'], {
          queryParams: { sort: 'stockAmount', direction: 'desc' },
        });
      case SalesReportItemType.CustomerReceivables:
        return this._router.navigate(['/partner', 'customer'], {
          queryParams: { sort: 'debt', direction: 'desc' },
        });
      case SalesReportItemType.SupplierPayables:
        return this._router.navigate(['/partner', 'supplier'], {
          queryParams: { sort: 'debt', direction: 'desc' },
        });
    }
  }

  private configureSilentRefresh() {
    interval(60 * 1000)
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.fetchData({ withLoading: false }));
  }
}
