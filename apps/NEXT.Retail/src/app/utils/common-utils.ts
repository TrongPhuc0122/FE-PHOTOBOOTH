import { signal } from '@angular/core';
import { NumericPipe, ParamValue, Previewer } from '@next/d-mat-component';
import {
  startOfDay,
  endOfDay,
  addDays,
  startOfMonth,
  endOfMonth,
  addMonths,
  formatDistanceStrict,
  format,
  startOfYear,
  endOfYear,
} from 'date-fns';
import { vi } from 'date-fns/locale';
import { IOption, NumberRangeValue } from '@next.client/shared';
import { ParamKey } from '../models/shared/param-key';
import { DNotification, DNotificationType } from '@next.client/d-mat-kit';

export const timeRangeOptions = signal<IOption[]>([
  {
    value: [startOfDay(new Date()), endOfDay(new Date())],
    text: $localize`:@@shared.label.today:Hôm nay`,
  },
  {
    value: [
      startOfDay(addDays(new Date(), -1)),
      endOfDay(addDays(new Date(), -1)),
    ],
    text: $localize`:@@shared.label.yesterday:Hôm qua`,
  },
  {
    value: [startOfDay(addDays(new Date(), -6)), endOfDay(new Date())],
    text: $localize`:@@shared.label.lastWeek:7 ngày qua`,
  },
  {
    value: [startOfMonth(new Date()), endOfMonth(new Date())],
    text: $localize`:@@shared.label.thisMonth:Tháng này`,
  },
  {
    value: [
      startOfMonth(addMonths(new Date(), -1)),
      endOfMonth(addMonths(new Date(), -1)),
    ],
    text: $localize`:@@shared.label.prevMonth:Tháng trước`,
  },
  {
    value: [startOfYear(new Date()), endOfYear(new Date())],
    text: $localize`:@@shared.label.thisYear:Năm nay`,
  },
]);

export const getHarmoniousColor = (index: number): string => {
  const primes = [
    0, 2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53,
  ];
  const prime = primes[index % primes.length];

  const baseHue = 215;
  const hueOffset = (prime * 37) % 360;
  const hue = (baseHue + hueOffset) % 360;
  const saturation = 99;
  const lightness = 50;

  return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
};

export const getFilePreviewerByExtension = (
  fileExtension: string
): Previewer => {
  switch (fileExtension) {
    case 'pdf':
      return Previewer.Pdf;
    case 'doc':
    case 'docx':
      return Previewer.Mammoth;
    case 'xls':
    case 'xlsx':
    case 'xlsm':
    case 'ppt':
    case 'pptx':
      return Previewer.Office;
    case 'jpg':
    case 'jpeg':
    case 'png':
    case 'gif':
    case 'bmp':
    case 'webp':
      return Previewer.Image;
    default:
      return Previewer.Url;
  }
};

export const getFileType = (fileName: string): string => {
  const extension = fileName.split('.').pop()?.toLowerCase();
  switch (extension) {
    case 'pdf':
      return 'pdf';
    case 'jpg':
    case 'jpeg':
      return 'jpg';
    case 'png':
      return 'png';
    case 'ppt':
      return 'ppt';
    case 'xlsx':
    case 'xls':
      return 'xls';
    case 'pptx':
      return 'pptx';
    case 'doc':
    case 'docx':
      return 'doc';
    case 'mp4':
      return 'mp4';
    case 'mp3':
      return 'mp3';
    case 'gif':
      return 'gif';
    case 'txt':
      return 'txt';
    case 'zip':
      return 'zip';
    case 'rar':
      return 'rar';
    default:
      return 'unknown';
  }
};

export const numericAxisTickFormatting = (value: number): string => {
  const units = [
    { threshold: 1_000_000_000, suffix: $localize`:@@shared.label.bilion:t` },
    { threshold: 1_000_000, suffix: $localize`:@@shared.label.milion:tr` },
    { threshold: 1_000, suffix: 'k' },
  ];

  const absValue = Math.abs(value);
  const sign = value < 0 ? '-' : '';

  for (const unit of units) {
    if (absValue >= unit.threshold) {
      const divided = absValue / unit.threshold;
      const formatted = Number.isInteger(divided)
        ? divided.toFixed(0)
        : divided.toFixed(1);
      return `${sign}${formatted} ${unit.suffix}`;
    }
  }

  return Number.isInteger(absValue)
    ? `${sign}${absValue}`
    : `${sign}${absValue.toFixed(1)}`;
};

export const nameAxisTickFormatting = (value: any): string => {
  return value.toString().startsWith('REPLACE_ME') ? '' : value;
};

export const timeDiff = (date: Date | string): string => {
  return formatDistanceStrict(date, new Date(), { locale: vi });
};

export const getNormalizedParamValue = (
  key: ParamKey,
  rawValue: unknown
): ParamValue | null => {
  if (rawValue == null || rawValue == undefined) return null;

  switch (key) {
    case ParamKey.Brands:
    case ParamKey.Channels:
    case ParamKey.Branches:
      const options = rawValue as IOption[];
      return options?.length ? options.map((o) => o.value) : null;
    case ParamKey.Platform:
    case ParamKey.Status:
    case ParamKey.IsCombo:
    case ParamKey.Linked:
    case ParamKey.Supplier:
    case ParamKey.Category:
    case ParamKey.Position:
    case ParamKey.Type:
    case ParamKey.FinanceFund:
    case ParamKey.DeliveryStatus:
      return (rawValue as IOption | null)?.value ?? null;
    case ParamKey.Revenue:
    case ParamKey.Purchase:
    case ParamKey.Debt:
      return (rawValue as NumberRangeValue[]).some((v) => isNumber(v))
        ? (rawValue as [NumberRangeValue, NumberRangeValue])
            .map((v) => (isNumber(v) ? v : ''))
            .join(',')
        : null;
    default:
      return null;
  }
};

const isNumber = (value: unknown): boolean => {
  return !isNaN(Number(value));
};

export const getNormalizedDateRangeParam = (
  rawValue: unknown
): Record<
  ParamKey.FromDate | ParamKey.ToDate,
  { value: number; ref: [Date, Date] }
> | null => {
  if (!rawValue) return null;

  const [from, to] = rawValue as [Date, Date];
  const ref: [Date, Date] = [from, to];

  return {
    [ParamKey.FromDate]: {
      value: Math.floor(startOfDay(from).toLocaleDate().getTime() / 1000),
      ref,
    },
    [ParamKey.ToDate]: {
      value: Math.floor(endOfDay(to).toLocaleDate().getTime() / 1000),
      ref,
    },
  };
};

export const getFiltersFromParams = (
  params: Partial<Record<ParamKey, { value: ParamValue; ref: unknown }>>
): {
  key: ParamKey;
  value: string;
  ref: unknown;
}[] => {
  return Object.entries(params).flatMap(([key, { value, ref }]) => {
    let displayValue = '';
    switch (key) {
      case ParamKey.FromDate:
        return [];
      case ParamKey.ToDate:
        displayValue = (ref as [Date, Date])
          .map((d) => format(d, 'dd/MM/yyyy'))
          .join(' - ');
        return { key: ParamKey.DateRange, value: displayValue, ref: ref };
      case ParamKey.Status:
      case ParamKey.IsCombo:
      case ParamKey.Linked:
      case ParamKey.Category:
      case ParamKey.Supplier:
      case ParamKey.Position:
      case ParamKey.FinanceFund:
      case ParamKey.Type:
      case ParamKey.Platform:
      case ParamKey.DeliveryStatus:
        displayValue = (ref as IOption).text;
        break;
      case ParamKey.Debt:
      case ParamKey.Revenue:
      case ParamKey.Purchase:
        displayValue = (ref as [number, number])
          .map((v) => new NumericPipe().transform(v))
          .join(' → ');
        break;
      case ParamKey.Channels:
      case ParamKey.Brands:
      case ParamKey.Branches:
        const options = ref as IOption[];
        return options.map((o) => ({
          key: key,
          value: o.text,
          ref: o,
        }));
    }

    return {
      key: key as ParamKey,
      value: displayValue,
      ref: ref,
    };
  });
};

export const toastOnNoneSelected = (notification: DNotification) => () => {
  notification.toast({
    type: DNotificationType.Error,
    message: $localize`:@@shared.message.noneFileSelected:Không có tệp nào được tải lên!`,
  });
};

export const toastDuplicatedFiles =
  (notification: DNotification) => (dupeFiles: File[]) => {
    notification.toast({
      type: DNotificationType.Warn,
      message: $localize`:@@shared.message.duplicatedFiles:Tệp *${dupeFiles
        .map((f) => f.name)
        .join(', ')}* đã được tải lên trước đó!`,
    });
  };
