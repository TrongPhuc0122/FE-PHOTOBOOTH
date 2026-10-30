import { AfterViewInit, Component, DestroyRef, ElementRef, inject, signal, ViewChild } from "@angular/core";
import { PhototakDashboardService } from "../../services/phototak-dashboard";
import { DashBoardQuery, PaymentMethod } from "@next.client/shared";
import { BoothInfor, BoothRevenue, CustomRevenue, DailyRevenuePoint, MonthDetails, MonthlyRevenue, MonthlyRevenuePoint, PaymentMethodRevenue, TodayRevenue } from "../../models/phototak/dashboard";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import * as echarts from 'echarts';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";
import { ReactiveFormsModule, FormControl } from "@angular/forms";
import { CommonModule } from "@angular/common";
import { MatButtonModule } from "@angular/material/button";
import { MatIconModule } from "@angular/material/icon";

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
        <div class="flex flex-col gap-6">
            <!-- Hàng 1: cards + revenue chart -->
            <div class="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-6">
                <!-- Doanh thu hôm nay -->
                <div class="flex flex-col gap-3 bg-[var(--mat-sys-surface-container-low)] rounded-3xl p-4">
                    <div>
                        <p class="text-xl font-bold">KẾT QUẢ BÁN HÀNG HÔM NAY</p>
                        <p class="text-gray-500 text-sm">TẤT CẢ CHI NHÁNH</p>
                    </div>

                    <div class="grid gap-3">
                        <div class="grid grid-cols-[60px_1fr] items-center gap-y-1 p-4 rounded-2xl !bg-blue-300/20">
                            <button mat-icon-button class="row-span-2 !bg-blue-500/10">
                                <mat-icon class="text-[--mat-sys-primary]">attach_money</mat-icon>
                            </button>
                            <p class="font-medium text-2xl sm:text-3xl text-[--mat-sys-primary]">
                                {{ today()?.finalPrice | number }}
                            </p>
                            <p class="text-gray-500">Doanh thu</p>
                        </div>

                        <div class="grid grid-cols-[60px_1fr] items-center gap-y-1 p-4 rounded-2xl !bg-emerald-300/20">
                            <button mat-icon-button class="row-span-2 !bg-emerald-500/10">
                                <mat-icon class="text-emerald-500">layers</mat-icon>
                            </button>
                            <p class="font-medium text-2xl sm:text-3xl text-emerald-500">
                                {{ today()?.transactionCount | number }}
                            </p>
                            <p class="text-gray-500">Số giao dịch</p>
                        </div>

                        <div class="grid grid-cols-[60px_1fr] items-center gap-y-1 p-4 rounded-2xl !bg-fuchsia-300/20">
                            <button mat-icon-button class="row-span-2 !bg-fuchsia-500/10">
                                <mat-icon class="text-fuchsia-500">person_outline</mat-icon>
                            </button>
                            <p class="font-medium text-2xl sm:text-3xl text-fuchsia-500">
                                {{ today()?.yesterdayFinalPrice | number }}
                            </p>
                            <p class="text-gray-500">Doanh thu hôm qua</p>
                        </div>

                        <div class="grid grid-cols-[60px_1fr] items-center gap-y-1 p-4 rounded-2xl !bg-orange-300/20">
                            <button mat-icon-button class="row-span-2 !bg-orange-500/10">
                                <mat-icon class="text-orange-500">person</mat-icon>
                            </button>
                            <p class="font-medium text-2xl sm:text-3xl text-orange-500">
                                {{ today()?.comparePercent | number }}%
                            </p>
                            <p class="text-gray-500">Tăng trưởng</p>
                        </div>
                    </div>
                </div>

                <!-- line chart -->
                <div class="rounded-3xl bg-[var(--mat-sys-surface-container-low)] p-5">
                    <div class="flex items-center justify-between mb-4">
                        <p class="text-xl font-bold">
                            DOANH THU THUẦN TỪ TẤT CẢ CHI NHÁNH
                        </p>
                    </div>

                    <div class="flex gap-2 rounded-full bg-gray-100 p-1 w-fit mb-4">
                        <button
                            class="rounded-full px-5 py-2 text-sm font-medium transition-all"
                            [class.bg-white]="lineRange() === DashBoardQuery.Last7Days"
                            [class.text-gray-900]="lineRange() === DashBoardQuery.Last7Days"
                            [class.shadow-sm]="lineRange() === DashBoardQuery.Last7Days"
                            [class.text-gray-500]="lineRange() !== DashBoardQuery.Last7Days"
                            (click)="lineRange.set(DashBoardQuery.Last7Days); selectLineRange()">
                            7 ngày
                        </button>

                        <button
                            class="rounded-full px-5 py-2 text-sm font-medium transition-all"
                            [class.bg-white]="lineRange() === DashBoardQuery.Last6Months"
                            [class.text-gray-900]="lineRange() === DashBoardQuery.Last6Months"
                            [class.shadow-sm]="lineRange() === DashBoardQuery.Last6Months"
                            [class.text-gray-500]="lineRange() !== DashBoardQuery.Last6Months"
                            (click)="lineRange.set(DashBoardQuery.Last6Months); selectLineRange()">
                            6 tháng
                        </button>

                        <button
                            class="rounded-full px-5 py-2 text-sm font-medium transition-all"
                            [class.bg-white]="lineRange() === DashBoardQuery.Custom"
                            [class.text-gray-900]="lineRange() === DashBoardQuery.Custom"
                            [class.shadow-sm]="lineRange() === DashBoardQuery.Custom"
                            [class.text-gray-500]="lineRange() !== DashBoardQuery.Custom"
                            (click)="lineRange.set(DashBoardQuery.Custom)">
                            Tùy chỉnh
                        </button>
                    </div>

                    @if (lineRange() === DashBoardQuery.Custom) {
                        <div class="relative mb-4">
                            <button
                                class="flex items-center gap-2 rounded-full border border-gray-200 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-all"
                                (click)="linePicker.open()">
                                <mat-icon class="!w-4 !h-4 !text-base text-gray-400">calendar_today</mat-icon>
                                @if (selectedFromLine.value && selectedToLine.value) {
                                    <span>{{ selectedFromLine.value | date:'dd/MM/yyyy' }} - {{ selectedToLine.value | date:'dd/MM/yyyy' }}</span>
                                } @else {
                                    <span class="text-gray-400">Chọn khoảng thời gian</span>
                                }
                            </button>

                            <mat-date-range-input
                                [rangePicker]="linePicker"
                                class="!absolute !inset-0 !opacity-0 !pointer-events-none">
                                <input matStartDate [formControl]="selectedFromLine">
                                <input matEndDate [formControl]="selectedToLine" (dateChange)="onCustomLineRangeChange()">
                            </mat-date-range-input>
                            <mat-date-range-picker #linePicker></mat-date-range-picker>
                        </div>
                    }

                    <div #revenueChart class="revenue-chart"></div>
                </div>
            </div>

            <!-- Hàng 2: booth chart + payment chart, full width -->
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
                <!-- bar chart -->
                <div class="rounded-3xl bg-[var(--mat-sys-surface-container-low)] p-5">
                    <div class="flex items-center justify-between mb-4">
                        <p class="text-xl font-bold">
                            TOP BOOTH
                        </p>
                    </div>

                    <div class="flex gap-2 rounded-full bg-gray-100 p-1 w-fit mb-4">
                        <button
                            class="rounded-full px-5 py-2 text-sm font-medium transition-all"
                            [class.bg-white]="barRange() === DashBoardQuery.Last7Days"
                            [class.text-gray-900]="barRange() === DashBoardQuery.Last7Days"
                            [class.shadow-sm]="barRange() === DashBoardQuery.Last7Days"
                            [class.text-gray-500]="barRange() !== DashBoardQuery.Last7Days"
                            (click)="barRange.set(DashBoardQuery.Last7Days); selectBarRange()">
                            7 ngày
                        </button>

                        <button
                            class="rounded-full px-5 py-2 text-sm font-medium transition-all"
                            [class.bg-white]="barRange() === DashBoardQuery.Last6Months"
                            [class.text-gray-900]="barRange() === DashBoardQuery.Last6Months"
                            [class.shadow-sm]="barRange() === DashBoardQuery.Last6Months"
                            [class.text-gray-500]="barRange() !== DashBoardQuery.Last6Months"
                            (click)="barRange.set(DashBoardQuery.Last6Months); selectBarRange()">
                            6 tháng
                        </button>

                        <button
                            class="rounded-full px-5 py-2 text-sm font-medium transition-all"
                            [class.bg-white]="barRange() === DashBoardQuery.Custom"
                            [class.text-gray-900]="barRange() === DashBoardQuery.Custom"
                            [class.shadow-sm]="barRange() === DashBoardQuery.Custom"
                            [class.text-gray-500]="barRange() !== DashBoardQuery.Custom"
                            (click)="barRange.set(DashBoardQuery.Custom)">
                            Tùy chỉnh
                        </button>
                    </div>

                    @if (barRange() === DashBoardQuery.Custom) {
                        <div class="relative mb-4">
                            <button
                                class="flex items-center gap-2 rounded-full border border-gray-200 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-all"
                                (click)="barPicker.open()">
                                <mat-icon class="!w-4 !h-4 !text-base text-gray-400">calendar_today</mat-icon>
                                @if (selectedFromBar.value && selectedToBar.value) {
                                    <span>{{ selectedFromBar.value | date:'dd/MM/yyyy' }} - {{ selectedToBar.value | date:'dd/MM/yyyy' }}</span>
                                } @else {
                                    <span class="text-gray-400">Chọn khoảng thời gian</span>
                                }
                            </button>

                            <mat-date-range-input
                                [rangePicker]="barPicker"
                                class="!absolute !inset-0 !opacity-0 !pointer-events-none">
                                <input matStartDate [formControl]="selectedFromBar">
                                <input matEndDate [formControl]="selectedToBar" (dateChange)="onCustomBarRangeChange()">
                            </mat-date-range-input>
                            <mat-date-range-picker #barPicker></mat-date-range-picker>
                        </div>
                    }

                    <div #boothChart class="booth-chart"></div>
                </div>

                <!-- pie chart -->
                <div class="rounded-3xl bg-[var(--mat-sys-surface-container-low)] p-5">
                    <div class="flex items-center justify-between mb-4">
                        <p class="text-xl font-bold">
                            PHƯƠNG THỨC THANH TOÁN
                        </p>
                    </div>

                    <div class="flex gap-2 rounded-full bg-gray-100 p-1 w-fit mb-4">
                        <button
                            class="rounded-full px-5 py-2 text-sm font-medium transition-all"
                            [class.bg-white]="pieRange() === DashBoardQuery.Last7Days"
                            [class.text-gray-900]="pieRange() === DashBoardQuery.Last7Days"
                            [class.shadow-sm]="pieRange() === DashBoardQuery.Last7Days"
                            [class.text-gray-500]="pieRange() !== DashBoardQuery.Last7Days"
                            (click)="pieRange.set(DashBoardQuery.Last7Days); selectPieRange()">
                            7 ngày
                        </button>

                        <button
                            class="rounded-full px-5 py-2 text-sm font-medium transition-all"
                            [class.bg-white]="pieRange() === DashBoardQuery.Last6Months"
                            [class.text-gray-900]="pieRange() === DashBoardQuery.Last6Months"
                            [class.shadow-sm]="pieRange() === DashBoardQuery.Last6Months"
                            [class.text-gray-500]="pieRange() !== DashBoardQuery.Last6Months"
                            (click)="pieRange.set(DashBoardQuery.Last6Months); selectPieRange()">
                            6 tháng
                        </button>

                        <button
                            class="rounded-full px-5 py-2 text-sm font-medium transition-all"
                            [class.bg-white]="pieRange() === DashBoardQuery.Custom"
                            [class.text-gray-900]="pieRange() === DashBoardQuery.Custom"
                            [class.shadow-sm]="pieRange() === DashBoardQuery.Custom"
                            [class.text-gray-500]="pieRange() !== DashBoardQuery.Custom"
                            (click)="pieRange.set(DashBoardQuery.Custom)">
                            Tùy chỉnh
                        </button>
                    </div>

                    @if (pieRange() === DashBoardQuery.Custom) {
                        <div class="relative mb-4">
                            <button
                                class="flex items-center gap-2 rounded-full border border-gray-200 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-all"
                                (click)="piePicker.open()">
                                <mat-icon class="!w-4 !h-4 !text-base text-gray-400">calendar_today</mat-icon>
                                @if (selectedFromPie.value && selectedToPie.value) {
                                    <span>{{ selectedFromPie.value | date:'dd/MM/yyyy' }} - {{ selectedToPie.value | date:'dd/MM/yyyy' }}</span>
                                } @else {
                                    <span class="text-gray-400">Chọn khoảng thời gian</span>
                                }
                            </button>

                            <mat-date-range-input
                                [rangePicker]="piePicker"
                                class="!absolute !inset-0 !opacity-0 !pointer-events-none">
                                <input matStartDate [formControl]="selectedFromPie">
                                <input matEndDate [formControl]="selectedToPie" (dateChange)="onCustomPieRangeChange()">
                            </mat-date-range-input>
                            <mat-date-range-picker #piePicker></mat-date-range-picker>
                        </div>
                    }

                    <div #paymentMethodChart class="payment-chart"></div>
                </div>
            </div>
        </div>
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

    // object
    readonly DashBoardQuery = DashBoardQuery;
    readonly dailyRevenuePoints = signal<DailyRevenuePoint[]>([]);
    readonly monthRevenuePoints = signal<MonthlyRevenuePoint[]>([]);
    readonly totalRevenue = signal(0);
    readonly transactionCount = signal(0);
    readonly from = signal('');
    readonly to = signal(' ');
    readonly today = signal<TodayRevenue | null>(null);
    readonly custom = signal<CustomRevenue | null>(null);
    readonly monthDetail = signal<MonthDetails | null>(null);
    readonly byBooth = signal<BoothRevenue[]>([]);
    readonly topBooth = signal<BoothRevenue[]>([]);
    readonly byPaymentMethod = signal<PaymentMethodRevenue[]>([]);
    readonly boothIssuse = signal<BoothInfor[]>([]);
    readonly branchCount = signal(0);
    readonly granularity = signal('');

    // chart range state
    readonly defaultRange = signal<DashBoardQuery>(DashBoardQuery.Last6Months);
    readonly lineRange = signal<DashBoardQuery>(this.defaultRange());
    readonly barRange = signal<DashBoardQuery>(this.defaultRange());
    readonly pieRange = signal<DashBoardQuery>(this.defaultRange());

    readonly selectedFromLine = new FormControl<Date | null>(null);
    readonly selectedToLine = new FormControl<Date | null>(null);
    readonly selectedFromBar = new FormControl<Date | null>(null);
    readonly selectedToBar = new FormControl<Date | null>(null);
    readonly selectedFromPie = new FormControl<Date | null>(null);
    readonly selectedToPie = new FormControl<Date | null>(null);

    // chart refs
    @ViewChild('revenueChart') revenueChartElement!: ElementRef;
    @ViewChild('boothChart') boothChartElement!: ElementRef;
    @ViewChild('paymentMethodChart') paymentMethodChartElement!: ElementRef;

    private revenueChart!: echarts.ECharts;
    private boothChart!: echarts.ECharts;
    private paymentMethodChart!: echarts.ECharts;

    // Danh sách phương thức thanh toán cố định — khung luôn đủ 4 lát, kể cả 0 giao dịch
    private readonly paymentMethodOrder: PaymentMethod[] = [
        PaymentMethod.Cash,
        PaymentMethod.Banking,
        PaymentMethod.Momo,
        PaymentMethod.VNPT,
    ];

    drawRevenueChart(): void {
        let xAxisData: string[] = [];
        let seriesData: number[] = [];

        switch (this.lineRange()) {
            case DashBoardQuery.Last7Days: {
                const data = this.dailyRevenuePoints();
                const days = this.getLast7DaysRange();
                xAxisData = days.map(d => this.formatDate(d.toISOString()));
                seriesData = days.map(d => {
                    const match = data.find(item => this.isSameDay(new Date(item.date), d));
                    return match ? Number(match.finalPrice) : 0;
                });
                break;
            }
            case DashBoardQuery.Last6Months: {
                const data = this.monthRevenuePoints();
                const months = this.getLast6MonthsRange();
                xAxisData = months.map(m => `${m.month.toString().padStart(2, '0')}/${m.year}`);
                seriesData = months.map(m => {
                    const match = data.find(item => item.month === m.month && item.year === m.year);
                    return match ? Number(match.finalPrice) : 0;
                });
                break;
            }
            case DashBoardQuery.Custom: {
                const from = this.selectedFromLine.value;
                const to = this.selectedToLine.value;
                const dataPoints = this.custom()?.dataPoints ?? [];

                if (from && to && this.granularity() === 'Month') {
                    const months = this.getMonthlyRange(from, to);
                    xAxisData = months.map(m => `${m.month.toString().padStart(2, '0')}/${m.year}`);
                    seriesData = months.map(m => {
                        const label = `${m.month.toString().padStart(2, '0')}/${m.year}`;
                        const match = dataPoints.find(item => item.label === label);
                        return match ? Number(match.finalPrice) : 0;
                    });
                } else if (from && to) {
                    const days = this.getDailyRange(from, to);
                    xAxisData = days.map(d => this.formatDate(d.toISOString()));
                    seriesData = days.map(d => {
                        const label = d.toISOString().slice(0, 10);
                        const match = dataPoints.find(item => item.label === label);
                        return match ? Number(match.finalPrice) : 0;
                    });
                } else {
                    xAxisData = dataPoints.map(item => item.label);
                    seriesData = dataPoints.map(item => Number(item.finalPrice));
                }
                break;
            }
        }

        const option: echarts.EChartsOption = {
            grid: { left: 50, right: 20, top: 20, bottom: 30 },
            tooltip: {
                trigger: 'axis',
                valueFormatter: (value) => Number(value).toLocaleString('vi-VN'),
            },
            xAxis: {
                type: 'category',
                data: xAxisData,
                axisLine: { lineStyle: { color: '#e5e7eb' } },
                axisTick: { show: false },
            },
            yAxis: {
                type: 'value',
                splitLine: { lineStyle: { type: 'dashed', color: '#f3f4f6' } },
                axisLine: { show: false },
                axisTick: { show: false },
            },
            series: [
                {
                    name: 'Doanh thu',
                    type: 'line',
                    data: seriesData,
                    smooth: true,
                    symbol: 'circle',
                    symbolSize: 6,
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

        this.revenueChart.setOption(option);
    }

    drawBoothChart(): void {

        const data = this.topBooth();

        const option: echarts.EChartsOption = {
            grid: { left: 100, right: 30, top: 20, bottom: 30 },
            tooltip: {
                trigger: 'axis',
                axisPointer: { type: 'shadow' },
                valueFormatter: (value) => Number(value).toLocaleString('vi-VN'),
            },
            xAxis: {
                type: 'value',
                splitLine: { lineStyle: { type: 'dashed', color: '#f3f4f6' } },
                axisLine: { show: false },
                axisTick: { show: false },
            },
            yAxis: {
                type: 'category',
                data: data.map(item => item.boothName),
                axisLine: { show: false },
                axisTick: { show: false },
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

        this.boothChart.setOption(option);
    }

    drawPaymentMethodChart(): void {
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
                valueFormatter: (value) => Number(value).toLocaleString('vi-VN'),
            },
            legend: {
                bottom: 0,
                icon: 'circle',
                textStyle: { color: '#6b7280' },
            },
            series: [
                {
                    type: 'pie',
                    radius: ['70%'],
                    center: ['50%', '45%'],
                    avoidLabelOverlap: false,
                    itemStyle: {
                        borderColor: '#fff',
                        borderWidth: 2,
                    },
                    label: { show: false },
                    data: pieData,
                },
            ],
        };

        this.paymentMethodChart.setOption(option);
    }

    ngAfterViewInit(): void {
        this.revenueChart = echarts.init(this.revenueChartElement.nativeElement);
        this.boothChart = echarts.init(this.boothChartElement.nativeElement);
        this.paymentMethodChart = echarts.init(this.paymentMethodChartElement.nativeElement);

        this.loadToday();
        this.loadBarChart(this.barRange());
        this.loadLineChart(this.lineRange());
        this.loadPieChart(this.pieRange());
    }

    loadToday(): void {
        this._service.getToday()
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe({
                next: (response) => this.today.set(response),
                error: (err) => console.error('Error to load today-revenue', err)
            });
    }

    loadLineChart(range: DashBoardQuery, from?: string, to?: string): void {
        this._service.getLineChart(range, from, to)
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe({
                next: (response) => {
                    if (range === DashBoardQuery.Last7Days) {
                        this.dailyRevenuePoints.set(response as DailyRevenuePoint[]);
                    } else if (range === DashBoardQuery.Last6Months) {
                        this.monthRevenuePoints.set((response as MonthlyRevenue).dataPoints);
                    } else {
                        this.custom.set(response as CustomRevenue);
                        this.granularity.set((response as CustomRevenue).granularity);
                    }
                    this.drawRevenueChart();
                },
                error: (err) => console.error('Error to load line-chart', err)
            });
    }

    loadBarChart(range: DashBoardQuery, from?: string, to?: string): void {
        this._service.getBarChart(range, from, to)
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe({
                next: (response) => {
                    this.topBooth.set(response);
                    this.drawBoothChart();
                },
                error: (err) => console.error('Error to load bar-chart', err)
            });
    }

    loadPieChart(range: DashBoardQuery, from?: string, to?: string): void {
        this._service.getPieChart(range, from, to)
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe({
                next: (response) => {
                    this.byPaymentMethod.set(response);
                    this.drawPaymentMethodChart();
                },
                error: (err) => console.error('Error to load pie-chart', err)
            });
    }

    selectLineRange(): void {
        const range = this.lineRange();
        if (range === DashBoardQuery.Custom) {
            const from = this.selectedFromLine.value;
            const to = this.selectedToLine.value;
            if (!from || !to) {
                console.error('From and to must not be empty');
                return;
            }
            this.loadLineChart(range, from.toISOString(), to.toISOString());
            return;
        }
        this.loadLineChart(range);
    }

    onCustomLineRangeChange(): void {
        const from = this.selectedFromLine.value;
        const to = this.selectedToLine.value;
        if (!from || !to) return;
        this.loadLineChart(DashBoardQuery.Custom, from.toISOString(), to.toISOString());
    }

    selectBarRange(): void {
        const range = this.barRange();
        if (range === DashBoardQuery.Custom) {
            const from = this.selectedFromBar.value;
            const to = this.selectedToBar.value;
            if (!from || !to) {
                console.error('From and to must not be empty');
                return;
            }
            this.loadBarChart(range, from.toISOString(), to.toISOString());
            return;
        }
        this.loadBarChart(range);
    }

    onCustomBarRangeChange(): void {
        const from = this.selectedFromBar.value;
        const to = this.selectedToBar.value;
        if (!from || !to) return;
        this.loadBarChart(DashBoardQuery.Custom, from.toISOString(), to.toISOString());
    }

    selectPieRange(): void {
        const range = this.pieRange();
        if (range === DashBoardQuery.Custom) {
            const from = this.selectedFromPie.value;
            const to = this.selectedToPie.value;
            if (!from || !to) {
                console.error('From and to must not be empty');
                return;
            }
            this.loadPieChart(range, from.toISOString(), to.toISOString());
            return;
        }
        this.loadPieChart(range);
    }

    onCustomPieRangeChange(): void {
        const from = this.selectedFromPie.value;
        const to = this.selectedToPie.value;
        if (!from || !to) return;
        this.loadPieChart(DashBoardQuery.Custom, from.toISOString(), to.toISOString());
    }

    paymentMethodToText(method: PaymentMethod): string {
        switch (method) {
            case PaymentMethod.Cash: return 'Tiền mặt';
            case PaymentMethod.Banking: return 'Chuyển khoản';
            case PaymentMethod.Momo: return 'Momo';
            case PaymentMethod.VNPT: return 'VNPT Pay';
            default: return '';
        }
    }

    formatDate(date: string): string {
        switch (this.lineRange()) {
            case DashBoardQuery.Last7Days: {
                const d = new Date(date);
                const day = d.getDate().toString().padStart(2, '0');
                const month = (d.getMonth() + 1).toString().padStart(2, '0');
                return `${day}/${month}`;
            }
            case DashBoardQuery.Last6Months: {
                const d = new Date(date);
                const month = (d.getMonth() + 1).toString().padStart(2, '0');
                return `${month}/${d.getFullYear()}`;
            }
            case DashBoardQuery.Custom: {
                if (this.granularity() === 'Day') {
                    const d = new Date(date);
                    const day = d.getDate().toString().padStart(2, '0');
                    const month = (d.getMonth() + 1).toString().padStart(2, '0');
                    return `${day}/${month}`;
                } else if (this.granularity() === 'Month') {
                    const d = new Date(date);
                    const month = (d.getMonth() + 1).toString().padStart(2, '0');
                    return `${month}/${d.getFullYear()}`;
                } else if (this.granularity() === 'Year') {
                    const d = new Date(date);
                    return `${d.getFullYear()}`;
                } else {
                    console.error('Cannot find granularity in response');
                    return '';
                }
            }
        }
    }

    private getLast7DaysRange(): Date[] {
        const days: Date[] = [];
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        for (let i = 6; i >= 0; i--) {
            const d = new Date(today);
            d.setDate(d.getDate() - i);
            days.push(d);
        }
        return days;
    }

    private getLast6MonthsRange(): { month: number; year: number }[] {
        const months: { month: number; year: number }[] = [];
        const today = new Date();
        for (let i = 5; i >= 0; i--) {
            const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
            months.push({ month: d.getMonth() + 1, year: d.getFullYear() });
        }
        return months;
    }

    private getDailyRange(from: Date, to: Date): Date[] {
        const days: Date[] = [];
        const cursor = new Date(from);
        cursor.setHours(0, 0, 0, 0);
        const end = new Date(to);
        end.setHours(0, 0, 0, 0);
        while (cursor <= end) {
            days.push(new Date(cursor));
            cursor.setDate(cursor.getDate() + 1);
        }
        return days;
    }

    private getMonthlyRange(from: Date, to: Date): { month: number; year: number }[] {
        const months: { month: number; year: number }[] = [];
        const cursor = new Date(from.getFullYear(), from.getMonth(), 1);
        const end = new Date(to.getFullYear(), to.getMonth(), 1);
        while (cursor <= end) {
            months.push({ month: cursor.getMonth() + 1, year: cursor.getFullYear() });
            cursor.setMonth(cursor.getMonth() + 1);
        }
        return months;
    }

    private isSameDay(a: Date, b: Date): boolean {
        return a.getFullYear() === b.getFullYear()
            && a.getMonth() === b.getMonth()
            && a.getDate() === b.getDate();
    }
}