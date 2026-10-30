import { Injectable } from "@angular/core";
import { HttpClient, HttpContext } from "@angular/common/http";
import { Observable } from "rxjs";
import { PHOTOTAK_API_URL } from "../utils/phototak-constant";
import { Setting } from "../models/phototak/setting";

@Injectable({
    providedIn: 'root'
})
export class PhototakSettingService {
    private fetchUrl = `${PHOTOTAK_API_URL}/api/Setting`;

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
}