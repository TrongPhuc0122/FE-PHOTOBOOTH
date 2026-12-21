import { HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import {
  ENABLE_ALERT,
  ENABLE_ERROR_ALERT,
  ERROR_MESSAGE,
  SUCCESS_MESSAGE,
} from '../tokens';
import { catchError, tap, throwError } from 'rxjs';
import { inject } from '@angular/core';
import { DNotification, DNotificationType } from '@next.client/d-mat-kit';

// export const responseInterceptor: HttpInterceptorFn = (req, next) => {
//   const alertHelper = inject(AlertHelper);

//   let event$ = next(req);

//   if (req.context.get(ENABLE_ERROR_ALERT)) {
//     const errorMessage = req.context.get(ERROR_MESSAGE);

//     event$ = next(req).pipe(
//       catchError((event) => {
//         alertHelper.alert({
//           type: AlertType.Error,
//           title: $localize`:@@shared.label.error:Lỗi`,
//           message:
//             errorMessage ||
//             event?.error?.message ||
//             $localize`:@@response.message.error:Đã xảy ra lỗi không xác định. Vui lòng liên hệ quản trị viên để được hỗ trợ!`,
//           detail: errorMessage
//             ? event?.error?.message
//             : typeof event?.error === 'string'
//             ? event?.error
//             : '',
//         });

//         return throwError(() => event);
//       })
//     );
//   }

//   if (req.context.get(ENABLE_ALERT)) {
//     return event$.pipe(
//       tap((event) => {
//         if (event instanceof HttpResponse) {
//           const response = event.body as IApiResponse<any>;

//           alertHelper.alert({
//             type: response.isSuccess ? AlertType.Success : AlertType.Error,
//             title: $localize`:@@shared.label.notif:Thông báo`,
//             message: response.isSuccess
//               ? req.context.get(SUCCESS_MESSAGE) ||
//                 $localize`:@@response.message.success:Yêu cầu của bạn đã được thực hiện thành công!`
//               : req.context.get(FAILED_MESSAGE) ||
//                 response.message ||
//                 $localize`:@@response.message.failed:Yêu cầu thực hiện không thành công. Vui lòng liên hệ quản trị viên để được hỗ trợ!`,
//             detail: response.isSuccess
//               ? ''
//               : req.context.get(FAILED_MESSAGE)
//               ? response.message
//               : '',
//           });
//         }
//       })
//     );
//   }

//   return event$;
// };

export const responseInterceptor: HttpInterceptorFn = (req, next) => {
  const notification = inject(DNotification);

  let event$ = next(req);

  if (req.context.get(ENABLE_ERROR_ALERT)) {
    const errorMessage = req.context.get(ERROR_MESSAGE);

    event$ = next(req).pipe(
      catchError((response) => {
        // 401 được authorizeInterceptor xử lý (refresh token / đăng xuất), không báo lỗi ở đây
        if (response?.status === 401) return throwError(() => response);

        // 403 do policy quyền / 429 do rate limit: backend trả body rỗng
        const statusMessage =
          response?.status === 403
            ? $localize`:@@response.message.forbidden:Bạn không có quyền thực hiện thao tác này!`
            : response?.status === 429
            ? $localize`:@@response.message.tooManyRequests:Bạn thao tác quá nhiều lần. Vui lòng thử lại sau ít phút!`
            : '';

        notification.notify({
          type: DNotificationType.Error,
          message:
            response?.error?.message ||
            statusMessage ||
            errorMessage ||
            $localize`:@@response.message.error:Đã xảy ra lỗi không xác định. Vui lòng liên hệ quản trị viên để được hỗ trợ!`,
        });

        return throwError(() => response);
      })
    );
  }

  if (req.context.get(ENABLE_ALERT)) {
    return event$.pipe(
      tap((event) => {
        if (event instanceof HttpResponse) {
          notification.notify({
            type: DNotificationType.Success,
            title: $localize`:@@shared.label.notif:Thông báo`,
            message:
              req.context.get(SUCCESS_MESSAGE) ||
              $localize`:@@response.message.success:Yêu cầu của bạn đã được thực hiện thành công!`,
          });
        }
      })
    );
  }

  return event$;
};
