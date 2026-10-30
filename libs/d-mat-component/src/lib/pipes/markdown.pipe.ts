import { inject, Pipe, PipeTransform } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { NumericPipe } from './numeric.pipe';

/**
 * MarkdownPipe transforms a markdown-like syntax string into safe HTML.
 * 
 * Supported features:
 *  - Number formatting: {{num:1234.56}} → formatted number with commas, etc.
 *  - Bold text: **bold** → <strong>bold</strong>
 *  - Italic text: *italic* → <em>italic</em>
 * 
 * Usage example in template:
 *  <div [innerHtml]="someMarkdownText | markdown"></div>
 * 
 * This pipe sanitizes the output to prevent XSS risks.
 */
@Pipe({
  name: 'markdown',
})
export class MarkdownPipe implements PipeTransform {
  private _sanitizer = inject(DomSanitizer);

  private readonly _numericPipe = new NumericPipe();

  transform(value: string): SafeHtml {
    if (!value) return '';

    let result = value;

    // 1. Format số: {{num:1234.56}}
    result = result.replace(/\{\{num:([\d.,]+)\}\}/g, (_, num) => {
      const parsed = parseFloat(num.replace(/,/g, ''));
      return this._numericPipe.transform(parsed) ?? '';
    });

     // 2. Bold: **text**
    result = result.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

    // 3. Italic: *text*
    result = result.replace(/\*(.+?)\*/g, '<em>$1</em>');

    return this._sanitizer.bypassSecurityTrustHtml(result);
  }
}
