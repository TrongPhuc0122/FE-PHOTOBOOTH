import {
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { MatSelectModule } from '@angular/material/select';
import {
  CountUpDirective,
  DateTimeRangePickerComponent,
  NumericPipe,
  SelectModule,
  SKIP_LOADING,
} from '@next/d-mat-component';
import { SelectOptions } from '../utils/select-options';
import { AuthService } from '../services/auth.service';
import { ReportService } from '../services/report.service';
import * as echarts from 'echarts';
import {
  IOption,
  ThemeState,
  ECOption,
  SidenavService,
} from '@next.client/shared';
import { BreakpointObserver } from '@angular/cdk/layout';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { interval, map } from 'rxjs';
import {
  getHarmoniousColor,
  numericAxisTickFormatting,
  timeRangeOptions,
} from '../utils/common-utils';
import { HttpContext } from '@angular/common/http';
import { endOfDay, format } from 'date-fns';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatButtonModule } from '@angular/material/button';
import { MatTabsModule } from '@angular/material/tabs';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import {
  DashboardSection,
  DashboardService,
} from '../services/dashboard.service';

@Component({
  selector: 'revenue-chart',
  imports: [
    MatSelectModule,
    SelectModule,
    MatIconModule,
    CountUpDirective,
    MatMenuModule,
    DateTimeRangePickerComponent,
    MatButtonModule,
    MatTabsModule,
    MatProgressSpinner,
  ],
  template: `
    <section class="flex flex-wrap items-center gap-x-3 gap-y-2 mb-1 px-5 mt-3">
      <h3 class="text-lg font-medium max-sm:text-sm mt-1">
        <span i18n="@@revenue.chart.title" class="mr-1"
          >DOANH THU THUẦN TỪ</span
        >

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

      <div class="flex items-center gap-x-1 max-sm:text-sm">
        <mat-icon
          class="dark:text-[var(--mat-sys-primary)] text-[var(--mat-sys-primary-container)] min-w-7"
        >
          arrow_circle_right
        </mat-icon>
        <span
          [countUp]="totalData().toFixed(0)"
          class="text-[var(--mat-sys-primary)] font-bold"
        ></span>
      </div>

      <span class="flex-1"></span>

      <button
        mat-button
        [matMenuTriggerFor]="menuDate"
        aria-describedby="Date options menu button"
      >
        {{ dateSelectValue().text }}
      </button>

      <mat-menu #menuDate>
        @for (option of timeRangeOptions(); track option.value) {
        <button
          mat-menu-item
          aria-describedby="Date option button"
          (click)="dateSelectValue.set(option); fetchData()"
        >
          {{ option.text }}
        </button>
        }

        <div
          mat-menu-item
          (click)="$event.stopPropagation(); dtpicker.openPanel()"
        >
          <d-datetime-range
            #dtpicker
            triggerClass="bg-transparent focus-within:outline-none"
            i18n-placeholder="@@shared.placeholder.custom"
            placeholder="Tùy chọn"
            restrictToToday="true"
            (valueChange)="setDateSelectValue($event); $event && fetchData()"
          ></d-datetime-range>
        </div>
      </mat-menu>
    </section>

    <section>
      <mat-tab-group
        mat-stretch-tabs="false"
        mat-align-tabs="start"
        (selectedIndexChange)="
          selectedUnit.set(
            $event === 0
              ? 'day'
              : $event === 1
              ? 'hour'
              : $event === 2
              ? 'dayOfWeek'
              : $event === 3
              ? 'month'
              : ''
          );
          fetchData()
        "
      >
        <mat-tab i18n-label="@@chart.unit.day" label="Theo ngày"></mat-tab>
        <mat-tab i18n-label="@@chart.unit.hour" label="Theo giờ"></mat-tab>
        <mat-tab i18n-label="@@chart.unit.dayOfWeek" label="Theo thứ"></mat-tab>
        <mat-tab i18n-label="@@chart.unit.month" label="Theo tháng"></mat-tab>
      </mat-tab-group>
    </section>

    <section class="relative flex-1 px-5 mb-4">
      <!-- Loading -->
      @if (status() === 'loading') {
      <div class="absolute inset-0 grid place-content-center z-10">
        <mat-spinner [diameter]="40"></mat-spinner>
      </div>
      }
      <!-- Error -->
      @if (status() === 'error') {
      <div
        class="absolute inset-0 grid place-content-center text-[var(--mat-sys-error)]"
      >
        <p i18n="@@revenue.chart.message.error">
          Lỗi khi truy xuất dữ liệu doanh thu
        </p>
      </div>
      }
      <!-- Unauthorized -->
      @if (status() === 'unauthorized') {
      <div
        class="absolute inset-0 grid place-content-center text-[var(--mat-sys-outline-variant)]"
      >
        <p i18n="@@revenue.chart.message.unauthorized">
          Tài khoản này không được cấp quyền truy xuất dữ liệu báo cáo doanh thu
        </p>
      </div>
      }
      <!-- No entries found -->
      @if (status() === 'loaded' && !isDataAvailable()) {
      <div
        class="absolute inset-0 grid place-content-center text-[var(--mat-sys-outline-variant)]"
      >
        <p i18n="@@revenue.chart.message.noEntriesFound">
          Không có dữ liệu về doanh thu
        </p>
      </div>
      }
      <!-- Chart -->
      <div #chart class="md:min-h-96 min-h-[640px] h-full w-full"></div>
    </section>
  `,
  styles: [
    `
      :host {
        @apply flex flex-col h-full;
      }
    `,
  ],
})
export class RevenueChart {
  private _authService = inject(AuthService);
  private _reportService = inject(ReportService);
  private _chartElementRef =
    viewChild.required<ElementRef<HTMLDivElement>>('chart');
  private _numericPipe = new NumericPipe();
  private _themeState = inject(ThemeState);
  private _dashboardService = inject(DashboardService);
  private _sidenavService = inject(SidenavService);
  private _breakpointObserver = inject(BreakpointObserver);
  private _elementRef = inject(ElementRef);
  readonly selectOptions = inject(SelectOptions);

  mediumBreakpoint = toSignal(
    this._breakpointObserver
      .observe('(min-width: 768px)')
      .pipe(map((e) => e.matches))
  );

  defaultTimeRange = input<IOption<[Date, Date]>>();

  branchSelectValue = signal<IOption | null>(null);

  branchOptions = signal<IOption[]>([]);

  timeRangeOptions = timeRangeOptions;

  dateSelectValue = signal<IOption>(timeRangeOptions()[3]);

  totalData = computed(() =>
    this.response().reduce((result: number, pre) => (result += pre.revenue), 0)
  );

  isDataAvailable = computed(() =>
    this.response().some((d) => d.cost > 0 || d.revenue > 0 || d.profit > 0)
  );

  selectedUnit = signal<string>('day');

  status = signal<'idle' | 'loading' | 'loaded' | 'error' | 'unauthorized'>(
    'idle'
  );

  response = signal<
    {
      unit: string;
      time: string;
      revenue: number;
      cost: number;
      profit: number;
    }[]
  >([]);

  chart = signal<echarts.EChartsType | null>(null);

  chartOption = computed<ECOption>(() => {
    const valueAxis = {
      type: 'value' as any,
      axisLabel: {
        formatter: numericAxisTickFormatting,
        color: this._themeState.darkMode() ? '#c3c5d8' : '#434656',
      },
    };

    const categoryAxis = {
      show: !!this.response().length,
      type: 'category' as any,
      data: this.response().map((d) => `${d.time}`.padStart(2, '0')),
      axisLabel: {
        color: this._themeState.darkMode() ? '#c3c5d8' : '#434656',
        fontFamily: 'Roboto, "Segoe UI", Arial, sans-serif',
      },
    };

    const getBorderRadius = (value: number) =>
      value >= 0
        ? this.mediumBreakpoint()
          ? [5, 5, 0, 0]
          : [0, 5, 5, 0]
        : this.mediumBreakpoint()
        ? [0, 0, 5, 5]
        : [5, 0, 0, 5];

    return {
      darkMode: this._themeState.darkMode(),
      tooltip: {
        trigger: 'item',
        textStyle: {
          fontFamily: 'Roboto, "Segoe UI", Arial, sans-serif',
        },
        valueFormatter: (value: any, dataIndex: number) =>
          this._numericPipe.transform(value),
      },
      legend: {
        orient: 'horizontal',
        left: 'left',
        bottom: 0,
        type: 'scroll',
        textStyle: {
          fontFamily: 'Roboto, "Segoe UI", Arial, sans-serif',
          color: this._themeState.darkMode() ? '#c3c5d8' : '#434656',
        },
        pageIconColor: this._themeState.darkMode() ? '#c3c5d8' : '#434656',
        pageTextStyle: {
          color: this._themeState.darkMode() ? '#c3c5d8' : '#434656',
        },
      },
      xAxis: this.mediumBreakpoint() ? categoryAxis : valueAxis,
      yAxis: this.mediumBreakpoint() ? valueAxis : categoryAxis,
      grid: {
        left: 10,
        right: 10,
        top: 40,
        bottom: 60,
        containLabel: true,
      },
      series: [
        $localize`:@@shared.label.revenue:Doanh thu`,
        $localize`:@@revenue.chart.cost:Giá vốn & chi phí`,
        $localize`:@@shared.label.profit:Lợi nhuận`,
      ].map((name, index) => ({
        type: 'bar',
        name,
        barMaxWidth: this.response().length > 3 ? '30%' : '10%',
        color: getHarmoniousColor([0, 1, 3][index]),
        data: this.response().map((d) => {
          const value =
            index === 0 ? d.revenue : index === 1 ? d.cost : d.profit;
          return {
            value,
            itemStyle: { borderRadius: getBorderRadius(value) },
          };
        }),
      })),
    };
  });

  private _resizeObserver: ResizeObserver;

  constructor() {
    effect(() => {
      this.chart()?.setOption(this.chartOption(), true);
    });

    effect(() => {
      const event = this._dashboardService.navigationTarget();

      if (event?.section !== DashboardSection.RevenueChart) return;

      this._sidenavService.scrollTo({
        top: this._elementRef.nativeElement.offsetTop - 56 - 16, //toolbar and grid gap
        behavior: 'smooth',
      });
    });

    this.configureSilentRefresh();
  }

  ngOnInit() {
    this.fetchData();
  }

  ngAfterViewInit(): void {
    this.chart.set(echarts.init(this._chartElementRef().nativeElement));

    this._resizeObserver = new ResizeObserver(() => {
      this.resize(100);
    });

    this._resizeObserver.observe(this._chartElementRef().nativeElement);
  }

  setDateSelectValue(value: [Date, Date] | null): void {
    if (value) {
      this.dateSelectValue.set({
        text: `${format(value[0], 'dd/MM/yyyy')} - ${format(
          value[1],
          'dd/MM/yyyy'
        )}`,
        value: [value[0], endOfDay(value[1])],
      });
      this.fetchData();
    }
  }

  fetchData(options: { withLoading: boolean } = { withLoading: true }): void {
    if (this._authService.permissions()?.includes('GetOverviewReport')) {
      options.withLoading && this.status.set('loading');

      this._reportService
        .fetchRevenue(
          this.dateSelectValue().value,
          this.selectedUnit(),
          this.branchSelectValue()?.value,
          new HttpContext().set(SKIP_LOADING, true)
        )
        .subscribe({
          error: (_) => this.status.set('error'),
          next: (response) => {
            this.status.set('loaded');
            this.response.set(response);
          },
        });
    } else this.status.set('unauthorized');
  }

  private resize(delay: number = 0): void {
    if (delay > 0) {
      const interval = setInterval(() => {
        this.chart()?.resize();
      }, 10);

      setTimeout(() => clearInterval(interval), delay);
    } else this.chart()?.resize();
  }

  private configureSilentRefresh() {
    interval(60 * 1000)
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.fetchData({ withLoading: false }));
  }

  ngOnDestroy(): void {
    this.chart()?.dispose();

    this._resizeObserver.disconnect();
  }
}
