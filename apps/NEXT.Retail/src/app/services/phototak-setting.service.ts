import { Injectable } from "@angular/core";
import { HttpClient, HttpContext } from "@angular/common/http";
import { Observable } from "rxjs";
import { environment } from '../../environments/environment.development';
import { Setting, SettingRecord } from "../models/phototak/setting";

@Injectable({
    providedIn: 'root'
})
export class PhototakSettingService {
    private fetchUrl = `${environment.apiUrl}/api/Setting`;

    constructor(private http: HttpClient) {}

    createSetting(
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
            boothIds: string[];
        },
        context?: HttpContext
    ): Observable<Setting> {
        return this.http.post<Setting>(this.fetchUrl, body, { context });
    }

    /** GET /api/Setting — mọi bản cấu hình đã tạo (không phân trang). */
    getAll(context?: HttpContext): Observable<SettingRecord[]> {
        return this.http.get<SettingRecord[]>(this.fetchUrl, { context });
    }

    /** GET /api/Setting/{id}. */
    getById(id: number, context?: HttpContext): Observable<SettingRecord> {
        return this.http.get<SettingRecord>(`${this.fetchUrl}/${id}`, { context });
    }
}
