import { DATE_PIPE_DEFAULT_OPTIONS } from '@angular/common';
import { LOCALE_ID } from '@angular/core';
import { OWL_DATE_TIME_LOCALE } from '@danielmoncada/angular-datetime-picker';

export const provideDateFormat = () => [
  {
    provide: DATE_PIPE_DEFAULT_OPTIONS,
    useValue: { dateFormat: 'dd/MM/yyyy HH:mm:ss' },
  },
  { provide: OWL_DATE_TIME_LOCALE, useExisting: LOCALE_ID },
];
