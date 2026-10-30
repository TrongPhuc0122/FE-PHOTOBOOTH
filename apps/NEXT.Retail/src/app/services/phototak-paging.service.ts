import { HttpContext } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { PagingService_v2, PageResult } from '@next.client/shared';

export abstract class PhototakPagingService<T, K extends string> extends PagingService_v2<T, K> {
    override fetch(context?: HttpContext): Observable<PageResult<T>> {
        return super.fetch(context).pipe(
            map((raw: any) => ({
                data: raw.items,
                index: raw.index,
                pageSize: raw.pageSize,
                totalCount: raw.totalCount,
                totalPages: raw.totalPages,
            }))
        );
    }
}