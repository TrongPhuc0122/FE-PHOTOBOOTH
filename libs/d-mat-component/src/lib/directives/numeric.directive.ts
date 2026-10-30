import {
  Directive,
  ElementRef,
  HostListener,
  inject,
  input,
  Renderer2,
} from '@angular/core';
import { NumericPipe } from '../pipes/numeric.pipe';

/**
 * Directive for formatting numeric input fields with thousand separators.
 *
 * It automatically formats the user input as a number with commas (e.g., 123,456,789)
 * while allowing exclusions for specific input values if provided.
 *
 * Supports:
 * - Input validation for numeric characters only
 * - Paste event sanitization
 * - Handling IME composition events (for languages like Chinese/Japanese)
 * - Formatting on blur (when input loses focus)
 *
 * Usage:
 * ```html
 * <input d-numeric [excludes]="['-', '+']" />
 * ```
 *
 * @input excludes - Optional array of values to exclude from formatting or validation.
 */
@Directive({
  selector: 'input[d-numeric]',
})
export class NumericDirective {
  private readonly _numericPipe: NumericPipe = new NumericPipe();

  excludeValues = input<any[]>([], { alias: 'excludes' });

  private _previousValue: string = '';
  private _isComposing: boolean = false;

  private readonly _elementRef = inject(ElementRef<HTMLInputElement>);
  private _renderer = inject(Renderer2);

  ngAfterViewInit(): void {
    const input = this._elementRef.nativeElement as HTMLInputElement;
    this.transform(input);

    this._renderer.setStyle(input, 'ime-mode', 'disabled');
  }

  @HostListener('blur', ['$event'])
  onBlur(event: any): void {
    const input = event.target as HTMLInputElement;
    this.transform(input);
  }

  @HostListener('paste', ['$event'])
  onPaste(event: any): void {
    event.preventDefault(); // Prevent paste behavior

    const input = event.target as HTMLInputElement;

    const pastedText = event.clipboardData?.getData('text') || '';
    input.value = pastedText.trim();

    // Retrigger the prevented event
    input.dispatchEvent(new Event('input', { bubbles: true }));

    this.transform(input);
  }

  @HostListener('keydown', ['$event'])
  onKeydown(event: any): void {
    const input = event.target as HTMLInputElement;
    this._previousValue = input.value;
  }

  @HostListener('input', ['$event'])
  onInput(event: InputEvent): void {
    const input = event.target as HTMLInputElement;

    if (this.excludeValues().includes(input.value)) return;

    const numericKeyRegex = /^\d*$/;

    if (input.value === '0-') input.value = '-0';

    if (this.invalidFloat(input.value)) {
      input.value = ['-', ''].includes(input.value) ? '0' : this._previousValue;
      event.preventDefault();
      input.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }

    const caretPosition = input.selectionStart ?? input.value.length;
    const dotIndex = input.value.indexOf('.');

    const isTypingDecimalPart = dotIndex !== -1 && caretPosition > dotIndex;

    if (
      numericKeyRegex.test(event.data ?? '') &&
      !this._isComposing &&
      !isTypingDecimalPart
    ) {
      this.transform(input);
    }
  }

  @HostListener('compositionstart', ['$event'])
  onCompositionStart(event: CompositionEvent): void {
    this._isComposing = true;
  }

  @HostListener('compositionupdate', ['$event'])
  onCompositionUpdate(event: CompositionEvent): void {
    const input = event.target as HTMLInputElement;
  }

  @HostListener('compositionend', ['$event'])
  onCompositionEnd(event: CompositionEvent): void {
    this._isComposing = false;
    this.transform(event.target as HTMLInputElement);
  }

  private transform(input: HTMLInputElement): void {
    const formattedValue = this.excludeValues().includes(input.value)
      ? input.value
      : this._numericPipe.transform(input.value);

    const cursorPos = input.selectionStart || 0;

    const preValue = input.value || '';

    if (formattedValue !== preValue) {
      this._renderer.setProperty(input, 'value', formattedValue);

      const newCursorPos =
        cursorPos + (formattedValue.length - preValue.length);
      if (input.setSelectionRange) {
        input.setSelectionRange(newCursorPos, newCursorPos);
      }
    }
  }

  private invalidFloat(value: string): boolean {
    return !/^-?\d+(\.\d*)?$/.test(value.replace(/,/g, ''));
  }
}
