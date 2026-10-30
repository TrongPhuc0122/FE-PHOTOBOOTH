import { Injectable } from "@angular/core";
import { Booth, BoothError, BoothOptionsDto } from "../models/phototak/booth";
import { ParamKey } from "../models/shared/param-key";
import { PHOTOTAK_API_URL } from "../utils/phototak-constant";
import { HttpContext, HttpParams } from "@angular/common/http";
import { map, Observable } from "rxjs";
import { PhototakPagingService } from "./phototak-paging.service";
import { PageResult } from "@next.client/shared";
import { SettingHistory } from "../models/phototak/setting.-history";
import { BoothSetting } from "../models/phototak/booth-setting";

@Injectable({
    providedIn: 'root',
})
export class PhototakBoothService extends PhototakPagingService<Booth, ParamKey> {

    constructor(){
        super(`${PHOTOTAK_API_URL}/api/Booths`);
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

    // #region BoothSetting
    getSetting(boothId: string, context?: HttpContext): Observable<BoothSetting> {
        return this.http.get<BoothSetting>(`${this.fetchUrl}/${boothId}/setting`, { context });
    }

    reportSetting(
        boothId: string,
        body: {
            camera: {
                ae: string; iso: string; tv: string; av: string; exposure: string;
                wb: string; metering: string; quality: string; flash: string;
                afMode: string; pictureStyle: string; driveMode: string;
            };
            printer: {
                colorCorrection: boolean; autoRotate: boolean; borderless: boolean;
                halfCut: boolean; printerDriverName: string;
            };
            system: {
                default: { language: string; country: string; runMode: string; server: string; serverAddress: string; };
                timer: {
                    previewSeconds: number; selectScreenSeconds: number; selectPhotoSeconds: number;
                    paymentWaitSeconds: number; errorScreenSeconds: number; selectFilterSeconds: number;
                    paymentMethodSeconds: number; unitPricePaymentSeconds: number; selectVoucherSeconds: number;
                    printWaitSeconds: number;
                };
                capture: {
                    totalShots: number; autoCaptureCountdown: number; shotsFor4Cut: number;
                    shotsFor8Cut: number; maxThumbnails: number; evfGcIntervalSeconds: number; evfOffMs: number;
                };
                audio: {
                    voiceGuide: boolean; backgroundMusic: boolean; volume: number; printBackgroundMusic: boolean;
                };
            };
            calledAt: string;
        },
        context?: HttpContext
    ): Observable<void> {
        return this.http.post<void>(`${this.fetchUrl}/${boothId}/setting`, body, { context });
    }

    getSettingHistory(
        boothId: string,
        parameters: {
            index?: number;
            pageSize?: number;
            sortBy?: string;
            sortDirection?: string;
            search?: string;
        },
        context?: HttpContext
    ): Observable<PageResult<SettingHistory>> {
        let params = new HttpParams();

        Object.entries(parameters).forEach(([key, value]) => {
            if (value !== undefined && value !== null) {
                params = params.set(key, value);
            }
        });

        return this.http
            .get<any>(`${this.fetchUrl}/${boothId}/setting-history`, { params, context })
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
    // #endregion
}