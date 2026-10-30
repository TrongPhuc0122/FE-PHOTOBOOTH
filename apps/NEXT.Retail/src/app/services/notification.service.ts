import { Injectable } from '@angular/core';
import { PagingService_v2 } from '@next.client/shared';
import { Notification } from '../models/shared/notification';
import { ParamKey } from '../models/shared/param-key';
import { environment } from '../../environments/environment.development';

@Injectable({
  providedIn: 'root',
})
export class NotificationService extends PagingService_v2<Notification, ParamKey> {
  constructor() {
    super(`${environment.apiUrl}/api/Notification/GetList`);
  }
}
