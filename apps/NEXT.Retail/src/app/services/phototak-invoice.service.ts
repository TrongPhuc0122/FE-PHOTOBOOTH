import { Injectable } from "@angular/core";
import { PhototakPagingService } from "./phototak-paging.service";
import { ParamKey } from "../models/shared/param-key";
import { environment } from '../../environments/environment.development';
import { HttpContext, HttpParams } from "@angular/common/http";
import { map, Observable } from "rxjs";
import { DetailInvoice } from "../models/phototak/invoice-detail";
import { PhototakInvoice } from "../models/phototak/invoice";
import { PageResult } from "@next.client/shared";

@Injectable({
    providedIn: 'root'
})
export class PhototakInvoiceService extends PhototakPagingService<PhototakInvoice, ParamKey>{
    constructor(){
        super(`${environment.apiUrl}/api/Invoices`);
    }

    getDetailById(id: number, context?: HttpContext): Observable<DetailInvoice> {
        return this.http.get<DetailInvoice>(`${this.fetchUrl}/detail/${id}`, { context });
    }
    
    getByBooth(
        boothId: string,
        parameters: {
            index?: number;
            pageSize?: number;
            sortBy?: string;
            sortDirection?: string;
            search?: string;
        },
        context?: HttpContext
    ): Observable<PageResult<PhototakInvoice>> {
        let params = new HttpParams().set('BoothId', boothId);

        Object.entries(parameters).forEach(([key, value]) => {
            if (value !== undefined && value !== null) {
                params = params.set(key, value);
            }
        });

        return this.http
            .get<any>(this.fetchUrl, { params, context })
            .pipe(
                map((raw) => ({
                    data: raw.items,
                    index: raw.index,
                    pageSize: raw.pageSize,
                    totalCount: raw.totalCount,
                    totalPages: raw.totalPages,
                }))
            );
    }

    getByVoucher(
        voucherId: number,
        parameters: {
            index?: number;
            pageSize?: number;
            sortBy?: string;
            sortDirection?: string;
            search?: string;
        },
        context?: HttpContext
    ): Observable<PageResult<PhototakInvoice>>{
        let params = new HttpParams().set('VoucherId', voucherId);

        Object.entries(parameters).forEach(([key, value]) => {
            if (value !== undefined && value !== null) {
                params = params.set(key, value);
            }
        });

        return this.http
            .get<any>(this.fetchUrl, { params, context })
            .pipe(
                map((raw) => ({
                    data: raw.items,
                    index: raw.index,
                    pageSize: raw.pageSize,
                    totalCount: raw.totalCount,
                    totalPages: raw.totalPages,
                }))
            );
    }
}