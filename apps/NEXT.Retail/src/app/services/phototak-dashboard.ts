import { inject, Injectable } from "@angular/core";
import { environment } from '../../environments/environment';
import { HttpClient, HttpContext, HttpParams } from "@angular/common/http";
import { DashBoardGranularity, DashBoardQuery } from "@next.client/shared";
import { BoothRevenue, CustomRevenue, PaymentMethodRevenue, TodayRevenue } from "../models/phototak/dashboard";
import { Observable, throwError } from "rxjs";

/** Khoảng thời gian gửi lên BE. from/to dạng 'yyyy-MM-dd' (BE hiểu là giờ VN, `to` lấy trọn ngày). */
export type DashboardRange = {
    range: DashBoardQuery;
    from?: string;
    to?: string;
};

@Injectable({
    providedIn: 'root'
})
export class PhototakDashboardService {
    private readonly http = inject(HttpClient);
    private readonly fetchUrl = `${environment.apiUrl}/api/Dashboard`;

    getToday(context?: HttpContext): Observable<TodayRevenue> {
        return this.http.get<TodayRevenue>(`${this.fetchUrl}/today`, { context });
    }

    /**
     * Luôn trả về dạng CustomRevenue (điểm đã được BE lấp đủ, kể cả điểm 0).
     * Với Last7Days / Last6Months + Auto, BE vẫn trả dạng cũ, nên gửi kèm độ chia mặc định của range đó.
     */
    getLineChart(
        query: DashboardRange,
        granularity: DashBoardGranularity = DashBoardGranularity.Auto,
        context?: HttpContext
    ): Observable<CustomRevenue> {
        if (granularity === DashBoardGranularity.Auto) {
            if (query.range === DashBoardQuery.Last7Days) granularity = DashBoardGranularity.Day;
            if (query.range === DashBoardQuery.Last6Months) granularity = DashBoardGranularity.Month;
        }
        const params = this.buildParams(query);
        if (!params) return throwError(() => new Error('From and To cannot be empty'));
        return this.http.get<CustomRevenue>(`${this.fetchUrl}/line-chart`, {
            params: params.set('granularity', granularity),
            context,
        });
    }

    getBarChart(query: DashboardRange, context?: HttpContext): Observable<BoothRevenue[]> {
        const params = this.buildParams(query);
        if (!params) return throwError(() => new Error('From and To cannot be empty'));
        return this.http.get<BoothRevenue[]>(`${this.fetchUrl}/bar-chart`, { params, context });
    }

    getPieChart(query: DashboardRange, context?: HttpContext): Observable<PaymentMethodRevenue[]> {
        const params = this.buildParams(query);
        if (!params) return throwError(() => new Error('From and To cannot be empty'));
        return this.http.get<PaymentMethodRevenue[]>(`${this.fetchUrl}/pie-chart`, { params, context });
    }

    private buildParams({ range, from, to }: DashboardRange): HttpParams | null {
        let params = new HttpParams().set('range', range);
        if (range === DashBoardQuery.Custom) {
            if (!from || !to) return null;
            params = params.set('from', from).set('to', to);
        }
        return params;
    }
}
