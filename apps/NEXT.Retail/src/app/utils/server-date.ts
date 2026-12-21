/** Backend serialize DateTime thành "dd/MM/yyyy HH:mm:ss" (Shared/DateTimeConverter.cs). */
export function parseServerDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const m = /^(\d{2})\/(\d{2})\/(\d{4})(?:\s+(\d{2}):(\d{2})(?::(\d{2}))?)?$/.exec(value.trim());
  if (m) {
    const [, d, mo, y, h = '0', mi = '0', s = '0'] = m;
    return new Date(+y, +mo - 1, +d, +h, +mi, +s);
  }
  const date = new Date(value);
  return isNaN(date.getTime()) ? null : date;
}

import { Pipe, PipeTransform } from '@angular/core';
import { formatDate } from '@angular/common';

/**
 * Thay cho DatePipe với chuỗi ngày từ backend: DatePipe hiểu "25/12/2026" là ngày không hợp lệ (và ném lỗi),
 * còn "09/12/2026" thành 12/09. Giá trị không đọc được thì hiện nguyên văn.
 */
@Pipe({ name: 'serverDate' })
export class ServerDatePipe implements PipeTransform {
  transform(value: string | null | undefined, format = 'dd/MM/yyyy HH:mm'): string {
    if (!value) return '-';
    const date = parseServerDate(value);
    return date ? formatDate(date, format, 'en-US') : value;
  }
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Ngày backend → giá trị cho <input type="datetime-local"> ("yyyy-MM-ddTHH:mm"). */
export function toDateTimeLocal(value: string | null | undefined): string {
  const d = parseServerDate(value);
  return d
    ? `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
    : '';
}

/**
 * Giá trị datetime-local → chuỗi ISO không múi giờ ("yyyy-MM-ddTHH:mm:ss").
 * Backend dùng DateTime.Parse theo culture của server: chỉ ISO là đọc đúng ở mọi culture,
 * còn "dd/MM/yyyy" bị đảo ngày/tháng hoặc lỗi 400.
 */
export function toServerDateInput(value: string | null | undefined): string | undefined {
  if (!value) return undefined;
  return value.length === 16 ? `${value}:00` : value;
}
