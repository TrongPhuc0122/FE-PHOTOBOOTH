import { inject, Injectable, LOCALE_ID } from '@angular/core';
import { StorageService } from '@next.client/shared';
import { environment } from '../../environments/environment.development';
import { PREFERED_LOCALE_KEY } from '../utils/constants';

@Injectable({
  providedIn: 'root',
})
export class LocaleService {
  private readonly storage = inject(StorageService);
  private readonly _localeId = inject(LOCALE_ID);
  private _currentLocale: string;

  constructor() {
    this.initialize();
  }

  initialize(): void {
    const locale = environment.production
      ? this.getPreferredLocale()
      : this._localeId;
    this.setLocale(locale);
  }

  setLocale(locale: string): void {
    if (this.isValidLocale(locale)) {
      this._currentLocale = locale;
      this.storage.setItem(PREFERED_LOCALE_KEY, locale);
    }
  }

  getLocale(): string {
    return this._currentLocale;
  }

  getAcceptLanguageHeader(): string {
    return this._currentLocale === 'vi'
      ? 'vi-VN,vi;q=0.9,en;q=0.8'
      : 'en-US,en;q=0.9,vi;q=0.8';
  }

  getLocalizedUrl(currentLocale: string, targetLocale: string): string {
    const basePath = new URL(document.baseURI).pathname
      .replace(/\/(vi|en)\/?$/, '')
      .replace(/\/$/, '');
    const currentLocalePath = `${basePath}/${currentLocale}`;
    const pathname = window.location.pathname;
    const currentUri = pathname.startsWith(currentLocalePath)
      ? pathname.slice(currentLocalePath.length)
      : pathname.replace(/^\/(vi|en)(?=\/|$)/, '');

    return `${basePath}/${targetLocale}${currentUri}${window.location.search}${window.location.hash}`;
  }

  private getPreferredLocale(): string {
    const storedLocale = this.storage.getItem<string>(PREFERED_LOCALE_KEY);
    if (storedLocale && this.isValidLocale(storedLocale)) {
      return storedLocale;
    }

    const pathLocale = this.getLocaleFromPath();
    if (pathLocale && this.isValidLocale(pathLocale)) {
      return pathLocale;
    }

    const browserLocale = this.getBrowserLocale();
    if (browserLocale && this.isValidLocale(browserLocale)) {
      console.log(browserLocale);
      return browserLocale;
    }

    return this._localeId;
  }

  private getLocaleFromPath(): string | null {
    const pathMatch = window.location.pathname.match(/(?:^|\/)(vi|en)(?:\/|$)/);
    return pathMatch ? pathMatch[1] : null;
  }

  private getBrowserLocale(): string | null {
    const browserLang = navigator.language || navigator.languages?.[0];
    if (browserLang?.startsWith('vi')) return 'vi';
    if (browserLang?.startsWith('en')) return 'en';
    return null;
  }

  private isValidLocale(locale: string): boolean {
    return ['vi', 'en'].includes(locale);
  }
}
