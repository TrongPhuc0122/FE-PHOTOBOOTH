import { isDevMode } from '@angular/core';
import { devEnvironment } from './environment.development';

/**
 * Backend public. Để '' hoặc null => gọi backend dev (environment.development.ts).
 *
 * Thứ tự chọn API (cao → thấp):
 *  1. API_URL trong config.json (public/config.json khi chạy local, biến môi trường API_URL khi chạy Docker)
 *     - đổi không cần build lại, chỉ cần tải lại trang. Để "" => bỏ qua.
 *  2. PUBLIC_API_URL bên dưới.
 *  3. devEnvironment.apiUrl.
 */
const PUBLIC_API_URL: string | null = 'https://next.nhgorganization.com/server/photobooth';

export const environment = {
  /** Theo kiểu build (nx build = production, nx serve = development), không theo backend đang gọi. */
  production: !isDevMode(),
  appName: 'Photobooth',
  apiUrl: PUBLIC_API_URL || devEnvironment.apiUrl,
};
