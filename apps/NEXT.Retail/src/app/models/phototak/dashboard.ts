import { PaymentMethod, Status } from '@next.client/shared'

export type Dashboard = {
    from?: string;
    to?: string;
    totalRevenue: number;
    transactionCount: number;
    today?: TodayRevenue;
    last7Days?: DailyRevenuePoint[];
    last6Months?: MonthlyRevenue;
    custom?: CustomRevenue;
    monthDetails?: MonthDetails;
    byBooth: BoothRevenue[];
    topBooths: BoothRevenue[];
    byPaymentMethod: PaymentMethodRevenue[];
    boothIssues: BoothInfor[];
    branchCount: number;
}

export type TodayRevenue = {
    finalPrice: number;
    transactionCount: number;
    yesterdayFinalPrice: number;
    comparePercent: number;
}

export type DailyRevenuePoint = {
    date: string;
    finalPrice: number;
    transactionCount: number;
}

export type MonthlyRevenue = {
    dataPoints: MonthlyRevenuePoint[];
    total6Months: number;
    averagePerMonth: number;
    currentMonthRevenue: number;
    compareWithLastMonth: number;
}

export type MonthlyRevenuePoint = {
    month: number;
    finalPrice: number;
    year: number;
}

export type MonthDetails = {
    month: number;
    year: number;
    finalPrice: number;
    transactionCount: number;
    averagePerDay: number;
}

export type BoothRevenue = {
    boothId: string;
    boothName: string;
    finalPrice: number;
    transactionCount: number;
    percent: number;
}

export type PaymentMethodRevenue = {
    paymentMethod: PaymentMethod;
    finalPrice: number;
    transactionCount: number;
    percent: number;
}

export type BoothInfor = {
    boothId: string;
    boothName: string;
    status: Status;
}

export type CustomRevenue = {
    /** Tên DashBoardGranularity BE đã dùng: Hour | Day | Week | Month | Quarter | Year */
    granularity: string;
    dataPoints: CustomRevenuePoint[];
    totalRevenue: number;
    transactionCount: number;
    averagePerPeriod: number;
}

export type CustomRevenuePoint = {
    label: string;
    /** Khoảng thời gian của điểm (giờ VN), nửa mở [start, end) */
    start: string;
    end: string;
    finalPrice: number;
    transactionCount: number;
}