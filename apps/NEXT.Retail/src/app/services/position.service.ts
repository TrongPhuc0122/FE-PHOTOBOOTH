import { Injectable } from '@angular/core';
import { Position } from '../models/product/product-detail';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment.development';
import { PagingService_v2 } from '@next.client/shared';
import { ParamKey } from '../models/shared/param-key';
import { HttpContext } from '@angular/common/http';

@Injectable({
  providedIn: 'root',
})
export class PositionService extends PagingService_v2<Position, ParamKey> {
  constructor() {
    super(`${environment.apiUrl}/api/Position/GetList`);
  }

  create(name: string, context?: HttpContext): Observable<Position> {
    return this.http.post<Position>(
      `${environment.apiUrl}/api/Position/Add`,
      { name },
      { context }
    );
  }

  delete(id: number, context?: HttpContext): Observable<unknown> {
    return this.http.delete<unknown>(
      `${environment.apiUrl}/api/Position/Delete`,
      { params: { id }, context }
    );
  }

  update(
    id: number,
    body: { name: string },
    context?: HttpContext
  ): Observable<Position> {
    return this.http.put<Position>(
      `${environment.apiUrl}/api/Position/Update`,
      { id, ...body },
      { context }
    );
  }
}
