import { inject, Injectable } from "@angular/core";
import { environment } from '../../environments/environment.development';
import { HttpClient, HttpContext, HttpParams } from "@angular/common/http";
import { DashBoardQuery, PaymentMethod } from "@next.client/shared";
import { BoothRevenue, CustomRevenue, DailyRevenuePoint, Dashboard, MonthlyRevenue, PaymentMethodRevenue, TodayRevenue } from "../models/phototak/dashboard";
import { Observable, throwError } from "rxjs";

@Injectable({
    providedIn: 'root'
})
export class PhototakDashboardService {
    private readonly http = inject(HttpClient);
    private readonly fetchUrl = `${environment.apiUrl}/api/Dashboard`;

    getToday(context?: HttpContext) : Observable<TodayRevenue>{
        return this.http.get<TodayRevenue>(`${this.fetchUrl}/today`,{ context });
    }

    getLineChart(
        range: DashBoardQuery, 
        from?: string, 
        to?: string,
        context?: HttpContext
    ) : Observable<DailyRevenuePoint[] | MonthlyRevenue | CustomRevenue>{
        if(range === DashBoardQuery.Custom && (!from || !to)){
            return throwError(() => new Error('From and To cannot be empty'));
        }
        let params = new HttpParams().set('range', range);
        if(range === DashBoardQuery.Custom){
            params = params.set('from', from!).set('to', to!);
        }
        return this.http.get<DailyRevenuePoint[] | MonthlyRevenue | CustomRevenue>(
            `${this.fetchUrl}/line-chart`,
            { params, context }
        );
    }

    getBarChart(
        range: DashBoardQuery, 
        from?: string, 
        to?: string,
        context?: HttpContext
    ) : Observable<BoothRevenue[]>{
        if(range === DashBoardQuery.Custom && (!from || !to)){
            return throwError(() => new Error('From and To cannot be empty'));
        }
        let params = new HttpParams().set('range', range);
        if(range === DashBoardQuery.Custom){
            params = params.set('from', from!).set('to', to!);
        }
        return this.http.get<BoothRevenue[]>(`${this.fetchUrl}/bar-chart`, { params, context });
    }

    getPieChart(
        range: DashBoardQuery, 
        from?: string, 
        to?: string,
        context?: HttpContext
    ) : Observable<PaymentMethodRevenue[]>{
        if(range === DashBoardQuery.Custom && (!from || !to)){
            return throwError(() => new Error('From and To cannot be empty'));
        }
        let params = new HttpParams().set('range', range);
        if(range === DashBoardQuery.Custom){
            params = params.set('from', from!).set('to', to!);
        }
        return this.http.get<PaymentMethodRevenue[]>(`${this.fetchUrl}/pie-chart`, { params, context });
    }
}