import { HttpClient } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { environment } from '../../environments/environment';
import { Observable } from "rxjs";
import { SummeryDto } from "../models/shared/summery";

@Injectable({ providedIn: 'root'})
export class SummeryService {
    private readonly _http = inject(HttpClient);
    private readonly _baseUrl = `${environment.apiUrl}/api/Summery`;

    getSummeryInfor() : Observable<SummeryDto> {
        return this._http.get<SummeryDto>(this._baseUrl);
    }
}