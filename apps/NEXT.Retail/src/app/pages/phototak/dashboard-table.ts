import { AfterViewInit, Component, DestroyRef, effect, ElementRef, inject, LOCALE_ID, signal, untracked, ViewChild } from "@angular/core";
import { CommonModule } from "@angular/common";
import { ReactiveFormsModule, FormControl } from "@angular/forms";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";
import { MatButtonModule } from "@angular/material/button";
import { MatIconModule } from "@angular/material/icon";
import { catchError, of, Subject, switchMap } from "rxjs";
import * as echarts from 'echarts';
import { DashBoardQuery, PaymentMethod, ThemeState } from "@next.client/shared";
import { DashboardRange, PhototakDashboardService } from "../../services/phototak-dashboard";
import { BoothRevenue, CustomRevenue, PaymentMethodRevenue, TodayRevenue } from "../../models/phototak/dashboard";

type ChartKey = 'line' | 'bar' | 'pie';

/** Rút gọn số trên trục: 100000 -> 100 N, 1200000 -> 1,2 Tr */

@Component({
    selector: 'dashboard',
    imports: [
        CommonModule,
        MatDatepickerModule,
        MatButtonModule,
        MatFormFieldModule,
        MatIconModule,
        MatInputModule,
        ReactiveFormsModule,
    ],
    template: `
        <ng-template #rangeTabs let-key>
            <div class="flex flex-wrap gap-1 rounded-3xl bg-[var(--mat-sys-surface-container-high)] p-1 w-fit mb-4">
                @for (opt of rangeOptions; track opt.value) {
                    <button
                        class="rounded-full px-4 py-2 text-sm font-medium transition-all"
                        [ngClass]="range[key]() === opt.value
                            ? 'bg-[var(--mat-sys-surface)] text-[var(--mat-sys-on-surface)] shadow-sm'
                            : 'text-[var(--mat-sys-on-surface-variant)]'"
                        (click)="selectRange(key, opt.value)">
                        {{ opt.label }}
                    </button>
                }
            </div>
        </ng-template>

        <div class="flex flex-col gap-6">
            <!-- Hàng 1: cards + revenue chart -->
            <div class="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-6">
                <!-- Doanh thu hôm nay -->
                <div class="flex flex-col gap-3 bg-[var(--mat-sys-surface-container-low)] rounded-3xl p-4">
                    <div>
                        <p i18n="@@photobooth.todaysSales" class="text-xl font-bold">KẾT QUẢ BÁN HÀNG HÔM NAY</p>
                        <p i18n="@@photobooth.allBranches2" class="text-[var(--mat-sys-on-surface-variant)] text-sm">TẤT CẢ CHI NHÁNH</p>
                    </div>

                    <div class="grid gap-3">
                        <div class="grid grid-cols-[60px_1fr] items-center gap-y-1 p-4 rounded-2xl !bg-blue-300/20">
                            <button mat-icon-button class="row-span-2 !bg-blue-500/10">
                                <mat-icon class="text-[--mat-sys-primary]">attach_money</mat-icon>
                            </button>
                            <p class="font-medium text-2xl sm:text-3xl text-[--mat-sys-primary]">
                                {{ (today()?.finalPrice ?? 0) | number }}
                            </p>
                            <p i18n="@@photobooth.revenue" class="text-[var(--mat-sys-on-surface-variant)]">Doanh thu</p>
                        </div>

                        <div class="grid grid-cols-[60px_1fr] items-center gap-y-1 p-4 rounded-2xl !bg-emerald-300/20">
                            <button mat-icon-button class="row-span-2 !bg-emerald-500/10">
                                <mat-icon class="text-emerald-500">layers</mat-icon>
                            </button>
                            <p class="font-medium text-2xl sm:text-3xl text-emerald-500">
                                {{ (today()?.transactionCount ?? 0) | number }}
                            </p>
                            <p i18n="@@photobooth.transactions" class="text-[var(--mat-sys-on-surface-variant)]">Số giao dịch</p>
                        </div>

                        <div class="grid grid-cols-[60px_1fr] items-center gap-y-1 p-4 rounded-2xl !bg-fuchsia-300/20">
                            <button mat-icon-button class="row-span-2 !bg-fuchsia-500/10">
                                <mat-icon class="text-fuchsia-500">history</mat-icon>
                            </button>
                            <p class="font-medium text-2xl sm:text-3xl text-fuchsia-500">
                                {{ (today()?.yesterdayFinalPrice ?? 0) | number }}
                            </p>
                            <p i18n="@@photobooth.yesterdaysRevenue" class="text-[var(--mat-sys-on-surface-variant)]">Doanh thu hôm qua</p>
                        </div>

                        <div class="grid grid-cols-[60px_1fr] items-center gap-y-1 p-4 rounded-2xl !bg-orange-300/20">
                            <button mat-icon-button class="row-span-2 !bg-orange-500/10">
                                <mat-icon class="text-orange-500">
                                    {{ (today()?.comparePercent ?? 0) < 0 ? 'trending_down' : 'trending_up' }}
                                </mat-icon>
                            </button>
                            <p class="font-medium text-2xl sm:text-3xl text-orange-500">
                                {{ (today()?.comparePercent ?? 0) | number:'1.0-1' }}%
                            </p>
                            <p i18n="@@photobooth.growth" class="text-[var(--mat-sys-on-surface-variant)]">Tăng trưởng</p>
                        </div>
                    </div>
                </div>

                <!-- line chart -->
                <div class="rounded-3xl bg-[var(--mat-sys-surface-container-low)] p-5">
                    <div class="flex items-center justify-between mb-4">
                        <p i18n="@@photobooth.netRevenueFromAllBranches" class="text-xl font-bold">DOANH THU THUẦN TỪ TẤT CẢ CHI NHÁNH</p>
                    </div>

                    <ng-container *ngTemplateOutlet="rangeTabs; context: { $implicit: 'line' }" />
                    <ng-container *ngTemplateOutlet="customPicker; context: { $implicit: 'line' }" />

                    <div #revenueChart class="revenue-chart"></div>
                </div>
            </div>

            <!-- Hàng 2: booth chart + payment chart -->
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
                <!-- bar chart -->
                <div class="rounded-3xl bg-[var(--mat-sys-surface-container-low)] p-5">
                    <div class="flex items-center justify-between mb-4">
                        <p class="text-xl font-bold">TOP BOOTH</p>
                    </div>

                    <ng-container *ngTemplateOutlet="rangeTabs; context: { $implicit: 'bar' }" />
                    <ng-container *ngTemplateOutlet="customPicker; context: { $implicit: 'bar' }" />

                    <div #boothChart class="booth-chart"></div>
                </div>

                <!-- pie chart -->
                <div class="rounded-3xl bg-[var(--mat-sys-surface-container-low)] p-5">
                    <div class="flex items-center justify-between mb-4">
                        <p i18n="@@photobooth.paymentMethods" class="text-xl font-bold">PHƯƠNG THỨC THANH TOÁN</p>
                    </div>

                    <ng-container *ngTemplateOutlet="rangeTabs; context: { $implicit: 'pie' }" />
                    <ng-container *ngTemplateOutlet="customPicker; context: { $implicit: 'pie' }" />

                    <div #paymentMethodChart class="payment-chart"></div>
                </div>
            </div>
        </div>

        <ng-template #customPicker let-key>
            @if (range[key]() === DashBoardQuery.Custom) {
                <div class="relative mb-4">
                    <button
                        class="flex items-center gap-2 rounded-full border border-[var(--mat-sys-outline-variant)] px-4 py-2 text-sm hover:bg-[var(--mat-sys-surface-container-high)] transition-all"
                        (click)="picker.open()">
                        <mat-icon class="!w-4 !h-4 !text-base text-[var(--mat-sys-on-surface-variant)]">calendar_today</mat-icon>
                        @if (customFrom[key].value && customTo[key].value) {
                            <span>{{ customFrom[key].value | date:'dd/MM/yyyy' }} - {{ customTo[key].value | date:'dd/MM/yyyy' }}</span>
                        } @else {
                            <span i18n="@@photobooth.selectADateRange" class="text-[var(--mat-sys-on-surface-variant)]">Chọn khoảng thời gian</span>
                        }
                    </button>

                    <mat-date-range-input
                        [rangePicker]="picker"
                        class="!absolute !inset-0 !opacity-0 !pointer-events-none">
                        <input matStartDate [formControl]="customFrom[key]">
                        <input matEndDate [formControl]="customTo[key]" (dateChange)="onCustomRangeChange(key)">
                    </mat-date-range-input>
                    <mat-date-range-picker #picker></mat-date-range-picker>
                </div>
            }
        </ng-template>
    `,
    styles: `
        .revenue-chart, .booth-chart, .payment-chart {
            width: 100%;
            height: 400px;
        }
    `
})
export class DashboardTable implements AfterViewInit {
    // inject
    private readonly _service = inject(PhototakDashboardService);
    private readonly _destroyRef = inject(DestroyRef);
    private readonly _localeId = inject(LOCALE_ID);
    private readonly _compact = new Intl.NumberFormat(this._localeId, { notation: 'compact', maximumFractionDigits: 1 });
    private readonly _host = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly _themeState = inject(ThemeState);

    // object
    readonly DashBoardQuery = DashBoardQuery;
    readonly rangeOptions: { value: DashBoardQuery; label: string }[] = [
        { value: DashBoardQuery.Today, label: $localize`:@@photobooth.today:Hôm nay` },
        { value: DashBoardQuery.Last7Days, label: $localize`:@@photobooth.7Days:7 ngày` },
        { value: DashBoardQuery.Last30Days, label: $localize`:@@photobooth.30Days:30 ngày` },
        { value: DashBoardQuery.ThisMonth, label: $localize`:@@photobooth.thisMonth:Tháng này` },
        { value: DashBoardQuery.Last6Months, label: $localize`:@@photobooth.6Months:6 tháng` },
        { value: DashBoardQuery.ThisYear, label: $localize`:@@photobooth.thisYear:Năm nay` },
        { value: DashBoardQuery.Custom, label: $localize`:@@photobooth.custom:Tùy chỉnh` },
    ];

    readonly today = signal<TodayRevenue | null>(null);
    readonly line = signal<CustomRevenue | null>(null);
    readonly topBooth = signal<BoothRevenue[]>([]);
    readonly byPaymentMethod = signal<PaymentMethodRevenue[]>([]);

    // chart range state — mỗi biểu đồ một bộ lọc riêng (key: ChartKey; để string vì template context không có kiểu)
    readonly range: Record<string, ReturnType<typeof signal<DashBoardQuery>>> = {
        line: signal(DashBoardQuery.Last6Months),
        bar: signal(DashBoardQuery.Last6Months),
        pie: signal(DashBoardQuery.Last6Months),
    };
    readonly customFrom: Record<string, FormControl<Date | null>> = {
        line: new FormControl<Date | null>(null),
        bar: new FormControl<Date | null>(null),
        pie: new FormControl<Date | null>(null),
    };
    readonly customTo: Record<string, FormControl<Date | null>> = {
        line: new FormControl<Date | null>(null),
        bar: new FormControl<Date | null>(null),
        pie: new FormControl<Date | null>(null),
    };

    // chart refs
    @ViewChild('revenueChart') revenueChartElement!: ElementRef<HTMLElement>;
    @ViewChild('boothChart') boothChartElement!: ElementRef<HTMLElement>;
    @ViewChild('paymentMethodChart') paymentMethodChartElement!: ElementRef<HTMLElement>;

    private revenueChart?: echarts.ECharts;
    private boothChart?: echarts.ECharts;
    private paymentMethodChart?: echarts.ECharts;

    // Danh sách phương thức thanh toán cố định — khung luôn đủ 4 lát, kể cả 0 giao dịch
    private readonly paymentMethodOrder: PaymentMethod[] = [
        PaymentMethod.Cash,
        PaymentMethod.Banking,
        PaymentMethod.Momo,
        PaymentMethod.VNPT,
    ];

    // switchMap: đổi range nhanh thì bỏ request cũ, tránh dữ liệu về sai thứ tự
    private readonly reload$: Record<ChartKey, Subject<DashboardRange>> = {
        line: new Subject(),
        bar: new Subject(),
        pie: new Subject(),
    };

    constructor() {
        // Đổi sáng/tối: đọc lại màu từ theme và vẽ lại (trước đây màu lưới hardcode nên mất ở giao diện sáng)
        effect(() => {
            this._themeState.darkMode();
            untracked(() => {
                this.drawRevenueChart();
                this.drawBoothChart();
                this.drawPaymentMethodChart();
            });
        });

        this.reload$.line.pipe(
            switchMap(q => this._service.getLineChart(q).pipe(catchError(err => {
                console.error('Error to load line-chart', err);
                return of(null);
            }))),
            takeUntilDestroyed(),
        ).subscribe(res => {
            this.line.set(res);
            this.drawRevenueChart();
        });

        this.reload$.bar.pipe(
            switchMap(q => this._service.getBarChart(q).pipe(catchError(err => {
                console.error('Error to load bar-chart', err);
                return of([] as BoothRevenue[]);
            }))),
            takeUntilDestroyed(),
        ).subscribe(res => {
            this.topBooth.set(res);
            this.drawBoothChart();
        });

        this.reload$.pie.pipe(
            switchMap(q => this._service.getPieChart(q).pipe(catchError(err => {
                console.error('Error to load pie-chart', err);
                return of([] as PaymentMethodRevenue[]);
            }))),
            takeUntilDestroyed(),
        ).subscribe(res => {
            this.byPaymentMethod.set(res);
            this.drawPaymentMethodChart();
        });
    }

    ngAfterViewInit(): void {
        this.revenueChart = echarts.init(this.revenueChartElement.nativeElement);
        this.boothChart = echarts.init(this.boothChartElement.nativeElement);
        this.paymentMethodChart = echarts.init(this.paymentMethodChartElement.nativeElement);

        const ro = new ResizeObserver(() => {
            this.revenueChart?.resize();
            this.boothChart?.resize();
            this.paymentMethodChart?.resize();
        });
        [this.revenueChartElement, this.boothChartElement, this.paymentMethodChartElement]
            .forEach(el => ro.observe(el.nativeElement));
        this._destroyRef.onDestroy(() => {
            ro.disconnect();
            this.revenueChart?.dispose();
            this.boothChart?.dispose();
            this.paymentMethodChart?.dispose();
        });

        this._service.getToday()
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe({
                next: (response) => this.today.set(response),
                error: (err) => console.error('Error to load today-revenue', err)
            });

        this.load('line');
        this.load('bar');
        this.load('pie');
    }

    selectRange(key: ChartKey, value: DashBoardQuery): void {
        this.range[key].set(value);
        this.load(key);
    }

    onCustomRangeChange(key: ChartKey): void {
        this.load(key);
    }

    private load(key: ChartKey): void {
        const range = this.range[key]();
        if (range !== DashBoardQuery.Custom) {
            this.reload$[key].next({ range });
            return;
        }
        const from = this.customFrom[key].value;
        const to = this.customTo[key].value;
        if (!from || !to) return; // chờ người dùng chọn đủ khoảng ngày
        // Gửi ngày theo lịch địa phương (yyyy-MM-dd), không qua toISOString để tránh lệch múi giờ
        this.reload$[key].next({ range, from: this.ymd(from), to: this.ymd(to) });
    }

    drawRevenueChart(): void {
        if (!this.revenueChart) return;
        const c = this.themeColors();
        const data = this.line();
        const points = data?.dataPoints ?? [];
        const isDay = data?.granularity === 'Day';
        const xAxisData = points.map(p => isDay ? this.dayLabel(p.label) : p.label);

        const option: echarts.EChartsOption = {
            grid: { left: 8, right: 20, top: 20, bottom: 8, containLabel: true },
            tooltip: {
                trigger: 'axis',
                backgroundColor: c.tooltipBg,
                borderColor: c.grid,
                textStyle: { color: c.text },
                valueFormatter: (value) => Number(value).toLocaleString(this._localeId),
            },
            xAxis: {
                type: 'category',
                data: xAxisData,
                axisLine: { lineStyle: { color: c.axis } },
                axisTick: { show: false },
                axisLabel: { color: c.textMuted, hideOverlap: true },
            },
            yAxis: {
                type: 'value',
                splitLine: { lineStyle: { type: 'dashed', color: c.grid } },
                axisLine: { show: false },
                axisTick: { show: false },
                axisLabel: { color: c.textMuted, hideOverlap: true, formatter: (v: number) => this._compact.format(v) },
            },
            series: [
                {
                    name: $localize`:@@photobooth.revenue:Doanh thu`,
                    type: 'line',
                    data: points.map(p => Number(p.finalPrice)),
                    smooth: true,
                    symbol: 'circle',
                    symbolSize: 6,
                    showSymbol: points.length <= 31,
                    lineStyle: { width: 3, color: '#2563eb' },
                    itemStyle: { color: '#2563eb' },
                    areaStyle: {
                        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                            { offset: 0, color: 'rgba(37,99,235,0.25)' },
                            { offset: 1, color: 'rgba(37,99,235,0)' },
                        ]),
                    },
                },
            ],
        };

        this.revenueChart.setOption(option, { notMerge: true });
    }

    drawBoothChart(): void {
        if (!this.boothChart) return;
        const c = this.themeColors();
        const data = this.topBooth();

        const option: echarts.EChartsOption = {
            grid: { left: 8, right: 24, top: 20, bottom: 8, containLabel: true },
            tooltip: {
                trigger: 'axis',
                axisPointer: { type: 'shadow' },
                backgroundColor: c.tooltipBg,
                borderColor: c.grid,
                textStyle: { color: c.text },
                valueFormatter: (value) => Number(value).toLocaleString(this._localeId),
            },
            xAxis: {
                type: 'value',
                splitLine: { lineStyle: { type: 'dashed', color: c.grid } },
                axisLine: { show: false },
                axisTick: { show: false },
                axisLabel: { color: c.textMuted, hideOverlap: true, formatter: (v: number) => this._compact.format(v) },
            },
            yAxis: {
                type: 'category',
                inverse: true,
                data: data.map(item => item.boothName),
                axisLine: { show: false },
                axisTick: { show: false },
                axisLabel: { color: c.text, width: 130, overflow: 'truncate' },
            },
            series: [
                {
                    type: 'bar',
                    data: data.map(item => Number(item.finalPrice)),
                    barWidth: 30,
                    itemStyle: {
                        color: '#2563eb',
                        borderRadius: [0, 6, 6, 0],
                    },
                },
            ],
        };

        this.boothChart.setOption(option, { notMerge: true });
    }

    drawPaymentMethodChart(): void {
        if (!this.paymentMethodChart) return;
        const c = this.themeColors();
        const data = this.byPaymentMethod();

        const colorMap: Record<number, string> = {
            [PaymentMethod.Cash]: '#0069ff',
            [PaymentMethod.Banking]: '#fd008f',
            [PaymentMethod.Momo]: '#ce01fe',
            [PaymentMethod.VNPT]: '#ffa800',
        };

        const pieData = this.paymentMethodOrder.map(method => {
            const match = data.find(item => item.paymentMethod === method);
            return {
                name: this.paymentMethodToText(method),
                value: match ? Number(match.finalPrice) : 0,
                itemStyle: { color: colorMap[method] },
            };
        });

        const option: echarts.EChartsOption = {
            tooltip: {
                trigger: 'item',
                backgroundColor: c.tooltipBg,
                borderColor: c.grid,
                textStyle: { color: c.text },
                valueFormatter: (value) => Number(value).toLocaleString(this._localeId),
            },
            legend: {
                bottom: 0,
                icon: 'circle',
                textStyle: { color: c.textMuted },
            },
            series: [
                {
                    type: 'pie',
                    radius: ['70%'],
                    center: ['50%', '45%'],
                    avoidLabelOverlap: false,
                    itemStyle: {
                        borderColor: c.surface,
                        borderWidth: 2,
                    },
                    label: { show: false },
                    data: pieData,
                },
            ],
        };

        this.paymentMethodChart.setOption(option, { notMerge: true });
    }

    paymentMethodToText(method: PaymentMethod): string {
        switch (method) {
            case PaymentMethod.Cash: return $localize`:@@photobooth.cash:Tiền mặt`;
            case PaymentMethod.Banking: return $localize`:@@photobooth.bankTransfer:Chuyển khoản`;
            case PaymentMethod.Momo: return 'Momo';
            case PaymentMethod.VNPT: return 'VNPT Pay';
            default: return '';
        }
    }

    /** Màu lưới, trục, chữ lấy từ theme hiện tại thay vì hardcode. */
    private themeColors() {
        return {
            text: this.cssColor('var(--mat-sys-on-surface)'),
            textMuted: this.cssColor('var(--mat-sys-on-surface-variant)'),
            grid: this.cssColor('var(--mat-sys-outline-variant)'),
            axis: this.cssColor('var(--mat-sys-outline)'),
            surface: this.cssColor('var(--mat-sys-surface-container-low)'),
            tooltipBg: this.cssColor('var(--mat-sys-surface-container-highest)'),
        };
    }

    /**
     * Resolve var(--...) (kể cả light-dark()) thành màu rgb thật.
     * getPropertyValue('--x') chỉ trả chuỗi gốc nên phải đo qua một phần tử tạm.
     */
    private cssColor(value: string): string {
        const probe = document.createElement('span');
        probe.style.display = 'none';
        probe.style.color = value;
        this._host.nativeElement.appendChild(probe);
        const color = getComputedStyle(probe).color;
        probe.remove();
        return color;
    }

    /** BE trả nhãn ngày dạng yyyy-MM-dd -> dd/MM */
    private dayLabel(label: string): string {
        const [, m, d] = label.split('-');
        return d && m ? `${d}/${m}` : label;
    }

    private ymd(d: Date): string {
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }
}
