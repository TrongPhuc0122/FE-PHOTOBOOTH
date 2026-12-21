import { Injectable } from "@angular/core";
import { PhototakPagingService } from "./phototak-paging.service";
import { ParamKey } from "../models/shared/param-key";
import { Topic, TopicOptions } from "../models/phototak/topic";
import { environment } from '../../environments/environment';
import { LayoutType } from "@next.client/shared";
import { HttpContext } from "@angular/common/http";
import { Observable } from "rxjs";


@Injectable({
    providedIn: 'root'
})
export class PhototakTopicService extends PhototakPagingService<Topic, ParamKey>{
    constructor(){
        super(`${environment.apiUrl}/api/Topics`);
    }

    fetchOptions(context?: HttpContext):  Observable<TopicOptions[]>{
        return this.http.get<TopicOptions[]>(`${this.fetchUrl}/options`, { context });
    }
    createTopic(
        body:{
            topicName: string,
            layoutType: LayoutType,
            branchCode?: string,
            frameIds: number[],
            avatar: string
        },
        context?: HttpContext
    ): Observable<Topic>{
        return this.http.post<Topic>(this.fetchUrl, body, { context });
    }

    updateTopic(
        id: number,
        body:{
            topicName: string,
            layoutType: LayoutType,
            branchCode?: string,
            frameIds: number[],
            avatar: string
        },
        context?: HttpContext
    ): Observable<Topic> {
        return this.http.put<Topic>(`${this.fetchUrl}/${id}`, body, { context });
    }

    deleteTopic(id: number, context?: HttpContext): Observable<Topic>{
        return this.http.delete<Topic>(`${this.fetchUrl}/${id}`, { context });
    }
}