import { Pipe, PipeTransform } from '@angular/core';

/**
 * NumericPipe formats numeric input values into a string with thousand separators.
 *
 * Features:
 * - Supports numbers, numeric strings, null, and undefined inputs.
 * - Defaults to formatting numbers with commas as thousand separators (e.g., 1,234,567).
 * - Handles negative numbers correctly.
 * - Preserves decimal parts if present.
 * - Returns "0" if input is invalid or not a number.
 *
 * Usage in template:
 *  {{ someNumber | numeric }}
 *  {{ someNumber | numeric: customFormatterRegex }}
 */
@Pipe({
  name: 'numeric',
})
export class NumericPipe implements PipeTransform {
  transform(
    value: number | string | undefined | null,
    formatter: RegExp = /\B(?=(\d{3})+(?!\d))/g,
    removeFormatter: RegExp = /[,-]/g
  ): string {
    const isNegative = `${value}`.startsWith('-');

    const numericValue = parseFloat(`${value}`.replace(removeFormatter, ''));

    if (isNaN(numericValue)) return '0';

    const [integerPart, decimalPart] = String(numericValue).split('.');

    const formattedInteger = integerPart
      .replace(formatter, ',');

    const formattedValue = `${formattedInteger}${
      decimalPart !== undefined ? `.${decimalPart}` : ''
    }`;

    return isNegative ? `-${formattedValue}` : formattedValue;
  }

  static parseNumeric = (
    value: string | number,
    removeFormatter: RegExp = /,/g
  ): number => {
    return parseFloat(`${value}`.replace(removeFormatter, ''));
  };
}
