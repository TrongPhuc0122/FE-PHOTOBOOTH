import { inject, Injectable, signal } from '@angular/core';
import { Channel, ChannelStatus } from '../models/online-sales/channel';
import { HttpContext } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment.development';
import { PagingService_v2 } from '@next.client/shared';
import { ParamKey } from '../models/shared/param-key';
import {
  ChannelRegisterParams,
  HaravanChannelRegister,
  LazadaChannelRegister,
  NhanhChannelRegister,
  PlatformChannelRegister,
  ShopeeChannelRegister,
  TiktokChannelRegister,
} from '../models/online-sales/channel-register';
import { Platform } from '../models/online-sales/platform';
import { DNotification, DNotificationType } from '@next.client/d-mat-kit';

@Injectable({
  providedIn: 'root',
})
export class ChannelService extends PagingService_v2<Channel, ParamKey> {
  private _notification = inject(DNotification);

  readonly authorizeUrl = signal<string | null>(null);

  private _register = signal<PlatformChannelRegister | null>(null);

  readonly register = this._register.asReadonly();

  private readonly _registerMap: Record<
    Platform,
    PlatformChannelRegister | null
  > = {
    [Platform.Shopee]: new ShopeeChannelRegister(),
    [Platform.Tiktok]: new TiktokChannelRegister(),
    [Platform.Lazada]: new LazadaChannelRegister(),
    [Platform.Haravan]: new HaravanChannelRegister(),
    [Platform.Nhanh]: new NhanhChannelRegister(),
    [Platform.DirectSales]: null,
  };

  constructor() {
    super(`${environment.apiUrl}/api/Shop/GetList`);
  }

  fetchTotalValue(context?: HttpContext): Observable<{ amount: number }> {
    return this.http.get<{ amount: number }>(
      `${environment.apiUrl}/api/Shop/GetTotal`,
      { params: this.httpParams(), context }
    );
  }

  setChannelRegister(platform: Platform | null) {
    if (platform) {
      this._register.set(this._registerMap[platform]);
    } else this._register.set(null);
  }

  authorize(redirectUrl: string, context?: HttpContext): Observable<string> {
    const register = this._register();

    if (!register) throw Error('No register found');

    return register.authorize(this.http, redirectUrl, context);
  }

  add(
    params: ChannelRegisterParams,
    context?: HttpContext
  ): Observable<Channel> {
    const register = this._register();

    if (!register) {
      this._notification.notify({
        type: DNotificationType.Error,
        message: $localize`:@@platform.message.connectFailed:Không thể liên kết với kênh bán vì không thể tìm thấy kết quả trả về từ sàn! Vui lòng thử lại hoặc liên hệ với quản trị viên để được hỗ trợ!`,
      });

      throw Error('No register found');
    }

    return register.add(this.http, params, context);
  }

  update(
    id: number,
    body: {
      status: ChannelStatus;
      enableQuantityUpdate: boolean;
      autoImportReturn: boolean;
      financeFundId?: number;
    },
    context?: HttpContext
  ): Observable<Channel> {
    return this.http.post<Channel>(
      `${environment.apiUrl}/api/Shop/Update`,
      { id, ...body },
      { context }
    );
  }
}
