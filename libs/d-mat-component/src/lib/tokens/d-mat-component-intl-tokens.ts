import { InjectionToken } from '@angular/core';
import {
  DateTimeIntl,
  IAlertIntl,
  IFileUploaderIntl,
  IModalIntl,
  ISelectIntl,
  ITableIntl,
  IValidationMessagesIntl,
} from '../models';

export const ALERT_INTL = new InjectionToken<IAlertIntl>('ALERT_INTL');

export const DATETIME_INTL = new InjectionToken<DateTimeIntl>('DATETIME_INTL');

export const FILE_UPLOADER_INTL = new InjectionToken<IFileUploaderIntl>(
  'FILE_UPLOADER_INTL'
);

export const MODAL_INTL = new InjectionToken<IModalIntl>('MODAL_INTL');

export const SELECT_INTL = new InjectionToken<ISelectIntl>('SELECT_INTL');

export const TABLE_INTL = new InjectionToken<ITableIntl>('TABLE_INTL');

export const VALIDATION_MESSAGES_INTL =
  new InjectionToken<IValidationMessagesIntl>('VALIDATION_MESSAGES_INTL');
