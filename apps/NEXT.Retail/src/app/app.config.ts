import {
  ApplicationConfig,
  provideAppInitializer,
  provideZoneChangeDetection,
  isDevMode,
} from '@angular/core';
import { provideRouter } from '@angular/router';
import { appRoutes } from './app.routes';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import {
  provideHttpClient,
  withFetch,
  withInterceptors,
} from '@angular/common/http';
import { authorizeInterceptor } from './interceptors/authorize.interceptor';
import {
  loadingInterceptor,
} from '@next/d-mat-component';
import {
  registerLocaleData,
} from '@angular/common';
import {
  responseInterceptor,
} from '@next.client/shared';
import { provideServiceWorker } from '@angular/service-worker';
import localeVi from '@angular/common/locales/vi';
import { provideDateFormat } from './providers/date-format.provider';
import { provideImageConfig } from './providers/image.provider';
import { provideAngularMaterialConfig } from './providers/material.provider';
import { appInitializer } from './providers/initialize-app.provider';
import { provideSharedLibraryConfig } from './providers/shared-lib.provider';
import { provideNativeDateAdapter } from '@angular/material/core';

registerLocaleData(localeVi);

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(appRoutes),
    provideAnimationsAsync(),
    provideHttpClient(
      withFetch(),
      withInterceptors([
        loadingInterceptor,
        authorizeInterceptor,
        responseInterceptor,
      ])
    ),
    provideImageConfig(),
    provideDateFormat(),
    provideAngularMaterialConfig(),
    provideSharedLibraryConfig(),
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000',
    }),
    provideAppInitializer(appInitializer),
    provideNativeDateAdapter(),
  ],
};
