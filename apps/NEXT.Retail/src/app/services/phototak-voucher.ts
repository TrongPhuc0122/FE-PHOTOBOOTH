import { Injectable } from "@angular/core";
import { PhototakPagingService } from "./phototak-paging.service";
import { Voucher } from "../models/phototak/voucher";
import { ParamKey } from "../models/shared/param-key";
import { environment } from '../../environments/environment';
import { HttpContext } from "@angular/common/http";
import { Observable } from "rxjs";

@Injectable({
    providedIn: 'root',
})
export class PhototakVoucherService extends PhototakPagingService<Voucher, ParamKey> {
    constructor(){
        super(`${environment.apiUrl}/api/Vouchers`);
    }

    createVoucher(
        body: {
            /** Rỗng = áp dụng mọi chi nhánh. */
            branchCodes: string[];
            voucherCode: string;
            discountPercent: number;
            purpose: string;
            startDate: string;
            endDate?: string;
            usageLimit?: number;
            creator: string;
        },
        context?: HttpContext
    ): Observable<Voucher>{
        return this.http.post<Voucher>(this.fetchUrl, body, { context });
    }

    deleteVoucher(id: number, context?: HttpContext): Observable<Voucher>{
        return this.http.delete<Voucher>(`${this.fetchUrl}/${id}`, { context });
    }

    updateVoucher(
            id: number,
            body: {
                /** Rỗng = áp dụng mọi chi nhánh. */
                branchCodes: string[];
                voucherCode: string;
                discountPercent: number;
                purpose: string;
                startDate: string;
                endDate?: string;
                usageLimit?: number;
                creator: string;
            },
            context?: HttpContext
        ): Observable<Voucher>{
            return this.http.put<Voucher>(`${this.fetchUrl}/${id}`, body, { context });
    }
}