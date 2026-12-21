/**
 * Backend dev (chạy local). Chỉ được dùng khi environment.ts để trống PUBLIC_API_URL
 * và config.json không khai báo API_URL. Mọi nơi trong app import từ './environment', không import file này.
 */
export const devEnvironment = {
  apiUrl: 'http://localhost:5092',
};
