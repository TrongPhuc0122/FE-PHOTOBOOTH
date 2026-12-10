import { Injectable } from "@angular/core";
import { Booth, BoothError, BoothOptionsDto } from "../models/phototak/booth";
import { ParamKey } from "../models/shared/param-key";
import { environment } from '../../environments/environment.development';
import { HttpContext, HttpParams } from "@angular/common/http";
import { map, Observable } from "rxjs";
import { PhototakPagingService } from "./phototak-paging.service";
import { PageResult } from "@next.client/shared";

@Injectable({
    providedIn: 'root',
})
export class PhototakBoothService extends PhototakPagingService<Booth, ParamKey> {

    constructor(){
        super(`${environment.apiUrl}/api/Booths`);
    }

    //#region BOOTH
    fetchOption(context?: HttpContext): Observable<BoothOptionsDto[]> {
        return this.http.get<BoothOptionsDto[]>(`${this.fetchUrl}/options`, { context });
    }
    
    createBooth(
        body: {
            branchCode: string;
            boothName: string;
            boothIp: string;
            brand: string;
            creator?: string;
        },
        context?: HttpContext
    ): Observable<Booth>{
        return this.http.post<Booth>(this.fetchUrl, body, { context });
    }

    deleteBooth(id: string, context?: HttpContext) : Observable<Booth>{
        return this.http.delete<Booth>(`${this.fetchUrl}/${id}`, { context });
    }

    updateBooth(
        id: string,
        body: {
            branchCode: string;
            boothName: string;
            boothIp: string;
            brand: string;
            creator?: string;
        },
        context?: HttpContext
    ): Observable<Booth>{
        return this.http.put<Booth>(`${this.fetchUrl}/${id}`, body, { context });
    }
    //#endregion

    // #region BoothError
    getErrors(
        boothId: string,
        parameters: {
            index?: number;
            pageSize?: number;
            sortBy?: string;
            sortDirection?: string;
            search?: string;
        },
        activeOnly: boolean = false,
        context?: HttpContext
    ): Observable<PageResult<BoothError>> {
        let params = new HttpParams().set('activeOnly', activeOnly);

        Object.entries(parameters).forEach(([key, value]) => {
            if (value !== undefined && value !== null) {
                params = params.set(key, value);
            }
        });

        return this.http
            .get<any>(`${this.fetchUrl}/${boothId}/errors`, { params, context })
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

    // #region BoothResource
    setStorage(
        boothId: string,
        paperMax?: number,
        ribbonMax?: number,
        context?: HttpContext
    ): Observable<Booth>{
        let params = new HttpParams();
        if(paperMax !== undefined && paperMax !== null) params = params.set('paperMax', paperMax);
        if(ribbonMax !== undefined && ribbonMax !== null) params = params.set('ribbonMax', ribbonMax);

        return this.http.put<Booth>(`${this.fetchUrl}/${boothId}/resources/storage`, null, { params, context });
    }
    // #endregion

    /** PUT /api/Booths/error/fix?boothId=&cause= — đánh dấu lỗi đã xử lý (backend tìm lỗi theo cause). */
    fixError(boothId: string, cause: string, context?: HttpContext): Observable<unknown> {
        const params = new HttpParams().set('boothId', boothId).set('cause', cause);
        return this.http.put(`${this.fetchUrl}/error/fix`, null, { params, context });
    }
}