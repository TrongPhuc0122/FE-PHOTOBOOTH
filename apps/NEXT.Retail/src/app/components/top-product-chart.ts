import {
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatSelectModule } from '@angular/material/select';
import {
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
  ECOption,
  IOption,
  ThemeState,
  SidenavService,
  exportExcel,
} from '@next.client/shared';
import { BreakpointObserver } from '@angular/cdk/layout';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { interval, map } from 'rxjs';
import {
  getHarmoniousColor,
  numericAxisTickFormatting,
  timeRangeOptions,
} from '../utils/common-utils';
import { endOfDay, format } from 'date-fns';
import { coerceBooleanProperty } from '@angular/cdk/coercion';
import { HttpContext } from '@angular/common/http';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { MatButtonModule } from '@angular/material/button';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import {
  DashboardSection,
  DashboardService,
} from '../services/dashboard.service';
import { Platform } from '../models/online-sales/platform';
import { BarSeriesOption } from 'echarts/charts';

@Component({
  selector: 'top-product-chart',
  imports: [
    MatSelectModule,
    SelectModule,
    MatIconModule,
    MatMenuModule,
    DateTimeRangePickerComponent,
    MatProgressSpinner,
    MatButtonModule,
    MatPaginatorModule,
  ],
  template: ` <section class="flex flex-wrap items-center gap-x-3 gap-y-2 mb-1">
      <h3 class="text-lg font-medium max-sm:text-sm mt-1">
        <span i18n="@@product.chart.title" class="mr-1"
          >TOP SẢN PHẨM BÁN CHẠY TỪ</span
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

      <span class="flex-1"></span>

      <div class="flex items-center gap-x-3">
        @if (enableExcelExport()) {
        <button
          mat-button
          (click)="exportToExcel()"
          aria-describedby="Export to Excel button"
        >
          <mat-icon>download</mat-icon>
          <span class="max-sm:hidden" i18n="@@button.exportExcel"
            >Xuất Excel</span
          >
        </button>
        } @if (navigationData()) {
        <button
          mat-button
          (click)="
            navigationData.set(null);
            dateSelectValue.set(timeRangeOptions()[3]);
            fetchData()
          "
          aria-describedby="Restore branch filter button"
        >
          <mat-icon>arrow_back</mat-icon>
          <span i18n="@@button.return">Trở về</span>
        </button>
        } @let unit = displayUnit();
        <button
          mat-button
          (click)="
            displayUnit.set(
              unit === 'revenue'
                ? 'profit'
                : unit === 'profit'
                ? 'quantity'
                : 'revenue'
            );
            fetchData()
          "
          aria-describedby="Mode toggle button"
        >
          @if (unit === 'revenue') {
          <span i18n="@@chart.unit.revenue">Theo doanh thu</span>
          } @else if (unit === 'quantity') {
          <span i18n="@@chart.unit.quantity">Theo số lượng</span>
          } @else {
          <span i18n="@@chart.unit.profit">Theo lợi nhuận</span>
          }
        </button>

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
      </div>
    </section>

    <section class="relative flex-1">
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
        <p i18n="@@product.chart.message.error">
          Lỗi khi truy xuất dữ liệu sản phẩm
        </p>
      </div>
      }
      <!-- Unauthorized -->
      @if (status() === 'unauthorized') {
      <div
        class="absolute inset-0 grid place-content-center text-[var(--mat-sys-outline-variant)]"
      >
        <p i18n="@@product.chart.message.unauthorized">
          Tài khoản này không được cấp quyền truy xuất dữ liệu báo cáo sản phẩm
        </p>
      </div>
      }
      <!-- No entries found -->
      @if (status() === 'loaded' && !isDataAvailable()) {
      <div
        class="absolute inset-0 grid place-content-center text-[var(--mat-sys-outline-variant)]"
      >
        <p i18n="@@product.chart.message.noEntriesFound">
          Không có dữ liệu về sản phẩm
        </p>
      </div>
      }
      <!-- Chart -->
      <div #chart class="min-h-60 h-full w-full"></div>
    </section>

    <mat-paginator
      [length]="pagingParams().length"
      [pageSizeOptions]="[10, 15, 20]"
      (page)="fetchByPageData($event)"
    >
    </mat-paginator>`,
  styles: [
    `
      :host {
        @apply flex flex-col px-5 py-3 h-full;
      }
    `,
  ],
})
export class TopProductChart {
  enableExcelExport = input<boolean, boolean | string>(false, {
    transform: (v: boolean | string) => coerceBooleanProperty(v),
  });

  defaultTimeRange = input<IOption<[Date, Date]>>();

  protected readonly selectOptions = inject(SelectOptions);
  private readonly _authService = inject(AuthService);
  private readonly _reportService = inject(ReportService);
  private readonly _chartElementRef =
    viewChild.required<ElementRef<HTMLDivElement>>('chart');
  private readonly _numericPipe = new NumericPipe();
  private readonly _themeState = inject(ThemeState);
  private readonly _breakpointObserver = inject(BreakpointObserver);
  private readonly _dashboardService = inject(DashboardService);
  private readonly _sidenavService = inject(SidenavService);
  private readonly _elementRef = inject(ElementRef);

  mediumBreakpoint = toSignal(
    this._breakpointObserver
      .observe('(min-width: 768px)')
      .pipe(map((e) => e.matches))
  );

  branchSelectValue = signal<IOption | null>(null);

  branchOptions = signal<IOption[]>([]);

  timeRangeOptions = timeRangeOptions;

  dateSelectValue = signal<IOption>(timeRangeOptions()[3]);

  isDataAvailable = computed(() =>
    this.response().some((d) => d[this.displayUnit()] > 0)
  );

  displayUnit = signal<'quantity' | 'profit' | 'revenue'>('revenue');

  status = signal<'idle' | 'loading' | 'loaded' | 'error' | 'unauthorized'>(
    'idle'
  );

  pagingParams = signal<{
    length: number;
    pageSize: number;
    index: number;
  }>({
    length: 0,
    pageSize: 10,
    index: 0,
  });

  response = signal<
    {
      productId: number;
      productName: string;
      brand: string;
      revenue: number;
      quantity: number;
      profit: number;
      platforms: {
        name: Platform;
        revenue: number;
        quantity: number;
        profit: number;
      }[];
    }[]
  >([]);

  chart = signal<echarts.EChartsType | null>(null);

  chartOption = computed<ECOption>(() => {
    var series: BarSeriesOption[] = this.selectOptions.platform.map(
      (platform, index) => ({
        name: platform.text,
        type: 'bar',
        stack: 'total',
        label: {
          show: this.mediumBreakpoint(),
          position: 'insideLeft',
          formatter: (params: any) => {
            const value = params.value;
            if (value == null || value === 0) return '';
            return this._numericPipe.transform(value);
          },
        },
        emphasis: {
          disabled: true,
        },
        labelLayout: {
          hideOverlap: true,
        },
        itemStyle: { color: getHarmoniousColor([2, 1, 0, 3, 5, 6][index]) },
        barMaxWidth: this.response().length > 3 ? '80%' : '30%',
        data:
          this.status() === 'loaded'
            ? this.response()
                .sort(
                  (a, b) =>
                    (a as any)[this.displayUnit()] -
                    (b as any)[this.displayUnit()]
                )
                .map((product) => {
                  const p = product.platforms.find(
                    (pl) =>
                      pl.name.toLowerCase() === platform.value.toLowerCase()
                  );
                  return p ? p[this.displayUnit()] : null;
                })
            : [],
      })
    );

    const stackInfo: any = {};
    for (let i = 0; i < series[0].data!.length; ++i) {
      for (let j = 0; j < series.length; ++j) {
        const stackName = series[j].stack;
        if (!stackName) {
          continue;
        }
        if (!stackInfo[stackName]) {
          stackInfo[stackName] = {
            stackStart: [],
            stackEnd: [],
          };
        }
        const info = stackInfo[stackName];
        const data = series[j].data![i];
        if (data && data !== '-') {
          if (info.stackStart[i] == null) {
            info.stackStart[i] = j;
          }
          info.stackEnd[i] = j;
        }
      }
    }
    for (let i = 0; i < series.length; ++i) {
      const data = series[i].data;
      const info = stackInfo[series[i].stack!];
      for (let j = 0; j < series[i].data!.length; ++j) {
        // const isStart = info.stackStart[j] === i;
        const isEnd = info.stackEnd[j] === i;
        const rightBorder = isEnd ? 5 : 0;
        const leftBorder = 0;
        (data as any)[j] = {
          value: data![j],
          itemStyle: {
            borderRadius: [leftBorder, rightBorder, rightBorder, leftBorder],
          },
        };
      }
    }

    series.push({
      name: $localize`:@@shared.label.total:Tổng cộng`,
      type: 'bar',
      barWidth: 0,
      barGap: '-100%',
      label: {
        show: false,
      },
      itemStyle: {
        color: 'transparent',
      },
      tooltip: { show: true },
      data:
        this.status() === 'loaded'
          ? this.response()
              .sort(
                (a, b) =>
                  (a as any)[this.displayUnit()] -
                  (b as any)[this.displayUnit()]
              )
              .map((d) => d[this.displayUnit()])
          : [],
    });

    return {
      darkMode: this._themeState.darkMode(),
      tooltip: {
        trigger: 'axis',
        confine: true,
        textStyle: {
          fontFamily: 'Roboto, "Segoe UI", Arial, sans-serif',
        },
        formatter: (params: any) => {
          const validParams = params.filter(
            (item: any) =>
              item.value !== 0 &&
              item.value !== null &&
              item.value !== undefined
          );

          if (validParams.length === 0) return '';

          let result = `<h6 class="max-w-96 text-wrap leading-5 mb-2">${validParams[0].name}</h6>`;

          validParams.forEach((item: any) => {
            const val = this._numericPipe.transform(item.value);
            result += `
              <div class="flex justify-between gap-5">
                <span>${item.marker} ${item.seriesName}</span>
                <b>${val}</b>
              </div>`;
          });

          return result;
        },
      },
      // legend: {
      //   orient: 'horizontal',
      //   left: 'left',
      //   bottom: 10,
      //   type: 'scroll',
      //   textStyle: {
      //     fontFamily: 'Roboto, "Segoe UI", Arial, sans-serif',
      //     color: this._themeState.darkMode() ? '#c3c5d8' : '#434656',
      //   },
      //   pageIconColor: this._themeState.darkMode() ? '#c3c5d8' : '#434656',
      //   pageTextStyle: {
      //     color: this._themeState.darkMode() ? '#c3c5d8' : '#434656',
      //   },
      // },
      xAxis: {
        type: 'value' as any,
        axisLabel: {
          formatter: numericAxisTickFormatting,
          color: this._themeState.darkMode() ? '#c3c5d8' : '#434656',
          interval: 0,
        },
      },
      yAxis: {
        show: this.isDataAvailable() && this.status() === 'loaded',
        type: 'category' as any,
        data: this.response()
          .sort(
            (a, b) =>
              (a as any)[this.displayUnit()] - (b as any)[this.displayUnit()]
          )
          .map((d) => d.productName),
        axisLabel: {
          color: this._themeState.darkMode() ? '#c3c5d8' : '#434656',
          fontFamily: 'Roboto, "Segoe UI", Arial, sans-serif',
          overflow: 'truncate',
          width: this.mediumBreakpoint() ? 240 : 50,
          align: 'left',
          margin: this.mediumBreakpoint() ? 240 : 50,
        },
      },
      grid: {
        left: 0,
        right: 20,
        top: 10,
        bottom: 10,
        outerBoundsContain: 'axisLabel',
        outerBoundsMode: 'same',
      },
      series,
    };
  });

  navigationData = signal<null | { text: string; value: number; ref: any }>(
    null
  );

  private _resizeObserver: ResizeObserver;

  constructor() {
    effect(() => {
      this.chart()?.setOption(this.chartOption(), true);
    });

    effect(() => {
      const event = this._dashboardService.navigationTarget();

      if (event?.section !== DashboardSection.TopProductChart) return;

      this.handleDashboardNavigation(event);
    });

    this.configureSilentRefresh();
  }

  ngOnInit() {
    if (this.defaultTimeRange())
      this.dateSelectValue.set(this.defaultTimeRange()!);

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

  exportToExcel(): void {
    this._reportService
      .fetchTopProducts(
        this.dateSelectValue().value,
        this.displayUnit(),
        0,
        99999,
        this.navigationData()?.ref === DashboardSection.BrandReportChart
          ? this.navigationData()?.value
          : undefined,
        this.navigationData()?.ref === DashboardSection.ChannelRevenueChart
          ? this.navigationData()?.value
          : undefined
      )
      .subscribe({
        next: (pageResult) => {
          const data = pageResult.data.map((product) => ({
            [$localize`:@@product.label.name:Tên hàng`]: product.productName,
            [$localize`:@@shared.label.brand:Thương hiệu`]: product.brand,
            [$localize`:@@shared.label.revenue:Doanh thu`]: product.revenue,
            [$localize`:@@product.chart.label.quantity:Số lượng bán`]:
              product.quantity,
          }));

          const fileName =
            $localize`:@@product.chart.file.name:Top sản phẩm bán chạy` +
            `_${format(this.dateSelectValue().value[0], 'dd-MM-yyyy')}_${format(
              this.dateSelectValue().value[1],
              'dd-MM-yyyy'
            )}`;

          exportExcel(data, fileName);
        },
      });
  }

  fetchByPageData(event: PageEvent): void {
    this.pagingParams.update((params) => ({
      ...params,
      index: event.pageIndex,
      pageSize: event.pageSize,
    }));

    this.fetchData();
  }

  fetchData(options: { withLoading: boolean } = { withLoading: true }): void {
    if (this._authService.permissions()?.includes('GetOverviewReport')) {
      options.withLoading && this.status.set('loading');

      untracked(() => {
        this._reportService
          .fetchTopProducts(
            this.dateSelectValue().value,
            this.displayUnit(),
            this.pagingParams().index,
            this.pagingParams().pageSize,
            this.navigationData()?.ref === DashboardSection.BrandReportChart
              ? this.navigationData()?.value
              : undefined,
            this.navigationData()?.ref === DashboardSection.ChannelRevenueChart
              ? this.navigationData()?.value
              : undefined,
            new HttpContext().set(SKIP_LOADING, true)
          )
          .subscribe({
            error: (_) => this.status.set('error'),
            next: (pageResult) => {
              this.status.set('loaded');
              this.response.set(pageResult.data);

              this.pagingParams.update((params) => ({
                index: pageResult.index,
                length: pageResult.totalCount,
                pageSize: pageResult.pageSize,
              }));
            },
          });
      });
    } else this.status.set('unauthorized');
  }

  private handleDashboardNavigation(event: {
    section: DashboardSection;
    data: any;
  }): void {
    this._sidenavService.scrollTo({
      top: this._elementRef.nativeElement.offsetTop - 56 - 16, //toolbar and grid gap
      behavior: 'smooth',
    });

    if (
      event.data?.from === DashboardSection.BrandReportChart ||
      event.data?.from === DashboardSection.ChannelRevenueChart
    ) {
      this.dateSelectValue.set(event.data?.timeRangeOption);
      this.branchSelectValue.set(null);

      this.navigationData.set({
        text: (event.data?.from === DashboardSection.BrandReportChart
          ? $localize`:@@shared.label.brand:Thương hiệu` +
            ` ${event.data.ref.brandName}`
          : $localize`:@@shared.label.channel:Kênh bán` +
            ` ${event.data.ref.shopName}`
        ).toUpperCase(),
        value:
          event.data?.from === DashboardSection.BrandReportChart
            ? event.data.ref.brandId
            : event.data.ref.shopId,
        ref: event.data?.from,
      });
    }

    this.fetchData();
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
