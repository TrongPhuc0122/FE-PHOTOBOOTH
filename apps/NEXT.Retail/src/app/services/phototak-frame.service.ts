import { Injectable } from "@angular/core";
import { PhototakPagingService } from "./phototak-paging.service";
import { ParamKey } from "../models/shared/param-key";
import { Frame, FrameOptions } from "../models/phototak/frame";
import { environment } from '../../environments/environment.development';
import { HttpContext, HttpParams } from "@angular/common/http";
import { map, Observable } from "rxjs";
import { PageResult } from "@next.client/shared";

@Injectable({
    providedIn: 'root'
})
export class PhototakFrameService extends PhototakPagingService<Frame, ParamKey>{

    constructor(){
        super(`${environment.apiUrl}/api/Frames`);
    }

    fetchOptions(context?: HttpContext): Observable<FrameOptions[]>{
        return this.http.get<FrameOptions[]>(`${this.fetchUrl}/options`, { context });
    }

    getByTopic(
        topicId: number,
        parameters: {
            index?: number;
            pageSize?: number;
            sortBy?: string;
            sortDirection?: string;
            search?: string;
        },
        context?: HttpContext
    ): Observable<PageResult<Frame>> {
        let params = new HttpParams().set('TopicId', topicId);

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
    createFrame(
        body:{ 
            branchCode?: string,
            branchName?: string,
            frameName: string,
            topicIds: number[],
            subject: string,
            background: string,
            overlay: string
        },
        context?: HttpContext
    ): Observable<Frame>{
        return this.http.post<Frame>(this.fetchUrl, body, { context });
    }

    updateFrame(
        id: number,
        body:{ 
            branchCode?: string,
            branchName?: string,
            frameName: string,
            topicIds: number[],
            subject: string,
            background: string,
            overlay: string
        },
        context?: HttpContext
    ): Observable<Frame>{
        return this.http.put<Frame>(`${this.fetchUrl}/${id}`, body, { context });
    }

    deleteFrame(
        id: number,
        context?: HttpContext
    ): Observable<Frame> {
        return this.http.delete<Frame>(`${this.fetchUrl}/${id}`, { context });
    }
    
}