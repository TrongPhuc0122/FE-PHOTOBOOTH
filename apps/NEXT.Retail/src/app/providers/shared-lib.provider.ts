import {
  AUTH_SERVICE,
  DMatComponentInternationalization,
  ENVIRONMENT,
  NAV_ITEMS,
  NAV_SHORTCUT_ITEMS,
} from '@next.client/shared';
import {
  DMatComponentIntl,
  NumericPipe,
  VALIDATION_MESSAGES,
} from '@next/d-mat-component';
import { navItems } from '../utils/nav-items';
import { VALIDATION } from '../utils/validation';
import { AuthService } from '../services/auth.service';
import {
  provideDMatKit,
  withNotification,
  withTable,
} from '@next.client/d-mat-kit';
import { format } from 'date-fns';
import { environment } from '../../environments/environment.development';

export const provideSharedLibraryConfig = () => [
  { provide: VALIDATION_MESSAGES, useValue: VALIDATION },
  { provide: DMatComponentIntl, useClass: DMatComponentInternationalization },
  {
    provide: NAV_ITEMS,
    useValue: [...navItems],
  },
  { provide: ENVIRONMENT, useValue: environment },
  {
    provide: NAV_SHORTCUT_ITEMS,
    useValue: [
      navItems[0],
      navItems[1],
      navItems[2],
      navItems[3],
    ].map((item, index) =>
      index === 0 ? item : { ...item, isRemovable: true }
    ),
  },
  { provide: AUTH_SERVICE, useExisting: AuthService },
  provideDMatKit(
    withNotification({
      intl: {
        titleError: $localize`:@@shared.label.error:Lỗi`,
        titleSuccess: $localize`:@@shared.label.success:Thành công`,
        titleWarn: $localize`:@@shared.label.warn:Cảnh báo`,
        buttonCloseLabel: $localize`:@@shared.label.close:Đóng`,
        buttonActionLabel: $localize`:@@shared.label.confirm:Xác nhận`,
      },
    }),
    withTable({
      options: { column: { dataAccessor } },
      intl: {
        noDataRow: $localize`:@@shared.message.noEntriesFound:Không tìm thấy dữ liệu`,
      },
    })
  ),
];

const dataAccessor = (data: any, name: string) => {
  const _data = data as any;
  const properties = name.split('.');

  const value = properties.reduce((currentValue, nestedProperty) => {
    currentValue = currentValue?.[nestedProperty];
    return currentValue;
  }, _data);

  if (typeof value === 'number') return new NumericPipe().transform(value);

  if (value instanceof Date || isISODateTimeString(value))
    return format(value, 'dd/MM/yyyy HH:mm:ss');

  return value;
};

const isISODateTimeString = (value: string): boolean => {
  const regex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z?$/;

  if (!regex.test(value)) return false;

  const date = new Date(value);
  return !isNaN(date.getTime());
};