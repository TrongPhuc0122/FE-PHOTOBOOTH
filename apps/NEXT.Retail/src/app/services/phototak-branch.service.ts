import { HttpClient, HttpContext } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { PageResult, PagingService_v2, Status } from "@next.client/shared";
import { Observable } from "rxjs";
import { environment } from "../../environments/environment.development";
import { SKIP_LOADING } from "@next/d-mat-component";
import { ParamKey } from "../models/shared/param-key";
import { BranchOptionDto, PhototakBranch } from "../models/company/phototak-branch";
import { PHOTOTAK_API_URL } from "../utils/phototak-constant";
import { PhototakPagingService } from "./phototak-paging.service";

@Injectable({
    providedIn: 'root',
})
export class PhototakBranchService extends PhototakPagingService<PhototakBranch, ParamKey> {
    constructor() {
        super(`${PHOTOTAK_API_URL}/api/Branches`);
    }
    fetchOptions(context?: HttpContext): Observable<BranchOptionDto[]> {
        return this.http.get<BranchOptionDto[]>(`${this.fetchUrl}/options`, { context });
    }

    createBranch(
        body: {
            branchName: string;
            branchCode: string;
            managerName: string;
            creator?: string;
            address: string;
            phoneNumber: string;
        },
        context?: HttpContext
    ): Observable<PhototakBranch> {
        return this.http.post<PhototakBranch>(this.fetchUrl, body, { context });
    }

    deleteBranch(id: number, context?: HttpContext): Observable<unknown> {
        return this.http.delete<unknown>(`${this.fetchUrl}/${id}`, { context });
    }

    updateBranch(
        id: number,
        body: {
            branchName: string;
            branchCode: string;
            managerName: string;
            creator?: string;
            address: string;
            phoneNumber: string;
        },
        context?: HttpContext
    ): Observable<PhototakBranch>{
        return this.http.put<PhototakBranch>(`${this.fetchUrl}/${id}`, body, { context });
    }
}