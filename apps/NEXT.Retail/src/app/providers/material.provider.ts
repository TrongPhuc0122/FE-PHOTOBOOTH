import { MAT_FORM_FIELD_DEFAULT_OPTIONS } from '@angular/material/form-field';
import { MatPaginatorIntl } from '@angular/material/paginator';
import { getVietnamesePaginatorIntl } from '@next.client/shared';

export const provideAngularMaterialConfig = () => [
  {
    provide: MAT_FORM_FIELD_DEFAULT_OPTIONS,
    useValue: { appearance: 'fill', subscriptSizing: 'dynamic' },
  },
  { provide: MatPaginatorIntl, useValue: getVietnamesePaginatorIntl() },
];
