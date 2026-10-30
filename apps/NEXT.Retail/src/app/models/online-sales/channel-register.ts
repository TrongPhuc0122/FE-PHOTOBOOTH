import { HttpClient } from '@angular/common/http';
import { HttpContext } from '@angular/common/http';
import { environment } from 'apps/NEXT.Retail/src/environments/environment.development';
import { Observable } from 'rxjs';
import { Channel } from './channel';
import { Platform } from './platform';

export type ChannelRegisterParams = {
  code: string;
  shopId?: string;
};

export interface PlatformChannelRegister {
  readonly buttonClass: string;
  readonly registerUrl: string;
  readonly platformKey: Platform;
  readonly platformName: string;

  authorize: (
    http: HttpClient,
    redirectUrl: string,
    context?: HttpContext
  ) => Observable<string>;

  add: (
    http: HttpClient,
    params: ChannelRegisterParams,
    context?: HttpContext
  ) => Observable<Channel>;
}

export class ShopeeChannelRegister implements PlatformChannelRegister {
  readonly buttonClass = '!bg-[#EE4D2D] !text-white';
  readonly registerUrl = 'https://shopee.vn/buyer/signup';
  readonly platformKey = Platform.Shopee;
  readonly platformName = this.platformKey;

  authorize(
    http: HttpClient,
    redirectUrl: string,
    context?: HttpContext
  ): Observable<string> {
    return http.get<string>(
      `${environment.apiUrl}/api/Shop/Shopee/Authorization`,
      { params: { redirectUrl }, context }
    );
  }

  add(
    http: HttpClient,
    { shopId, code }: ChannelRegisterParams,
    context?: HttpContext
  ): Observable<Channel> {
    return http.post<Channel>(
      `${environment.apiUrl}/api/Shop/Shopee/AddShop`,
      { shopId, code, platform: Platform.Shopee },
      { context }
    );
  }
}

export class TiktokChannelRegister implements PlatformChannelRegister {
  readonly buttonClass =
    '!bg-[#000101] shadow-[-3px_-3px_0px_#06F7E7,3px_3px_0px_#FE004E] !text-white';
  readonly registerUrl = 'https://seller-vn.tiktok.com/account/register';
  readonly platformKey = Platform.Tiktok;
  readonly platformName = 'Tiktok Shop';

  authorize(
    http: HttpClient,
    _: string,
    context?: HttpContext
  ): Observable<string> {
    return http.get<string>(
      `${environment.apiUrl}/api/Shop/Tiktok/Authorization`,
      { context }
    );
  }

  add(
    http: HttpClient,
    { code }: ChannelRegisterParams,
    context?: HttpContext
  ): Observable<Channel> {
    return http.post<Channel>(
      `${environment.apiUrl}/api/Shop/Tiktok/AddShop`,
      { code, platform: Platform.Tiktok },
      { context }
    );
  }
}

export class LazadaChannelRegister implements PlatformChannelRegister {
  readonly buttonClass =
    '!bg-gradient-to-r from-[#F67808] to-[#F54DD5] !text-white';
  readonly registerUrl = 'https://sellercenter.lazada.vn/';
  readonly platformKey = Platform.Lazada;
  readonly platformName = this.platformKey;

  authorize(
    http: HttpClient,
    redirectUrl: string,
    context?: HttpContext
  ): Observable<string> {
    return http.get<string>(
      `${environment.apiUrl}/api/Shop/Lazada/Authorization`,
      { params: { redirectUrl }, context }
    );
  }

  add(
    http: HttpClient,
    { code }: ChannelRegisterParams,
    context?: HttpContext
  ): Observable<Channel> {
    return http.post<Channel>(
      `${environment.apiUrl}/api/Shop/Lazada/AddShop`,
      { code, platform: Platform.Lazada },
      { context }
    );
  }
}

export class HaravanChannelRegister implements PlatformChannelRegister {
  readonly buttonClass = '!bg-[#08589d] !text-white';
  readonly registerUrl = 'https://accounts.haravan.com/account/register';
  readonly platformKey = Platform.Haravan;
  readonly platformName = this.platformKey;

  authorize(
    http: HttpClient,
    redirectUrl: string,
    context?: HttpContext
  ): Observable<string> {
    return http.get<string>(
      `${environment.apiUrl}/api/Shop/Haravan/Authorization`,
      { params: { redirectUrl }, context }
    );
  }

  add(
    http: HttpClient,
    { code }: ChannelRegisterParams,
    context?: HttpContext
  ): Observable<Channel> {
    return http.post<Channel>(
      `${environment.apiUrl}/api/Shop/Haravan/AddShop`,
      {},
      { context, params: { code } }
    );
  }
}

export class NhanhChannelRegister implements PlatformChannelRegister {
  readonly buttonClass = '!bg-[#c52026] !text-white';
  readonly registerUrl = 'https://nhanh.vn/login';
  readonly platformKey = Platform.Nhanh;
  readonly platformName = this.platformKey;

  authorize(
    http: HttpClient,
    redirectUrl: string,
    context?: HttpContext
  ): Observable<string> {
    return http.get<string>(
      `${environment.apiUrl}/api/Shop/Nhanh/Authorization`,
      { params: { redirectUrl }, context }
    );
  }

  add(
    http: HttpClient,
    { code }: ChannelRegisterParams,
    context?: HttpContext
  ): Observable<Channel> {
    return http.post<Channel>(
      `${environment.apiUrl}/api/Shop/Nhanh/AddShop`,
      {},
      { context, params: { code } }
    );
  }
}
