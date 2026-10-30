import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  input,
  signal,
  viewChildren,
} from '@angular/core';
import {
  AbstractControl,
  FormArray,
  FormControl,
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
  ReactiveFormsModule,
  ValidationErrors,
} from '@angular/forms';

/**
 * OtpInputComponent
 * 
 * A specialized input component for entering One-Time Password (OTP) codes, typically consisting of multiple numeric or alphanumeric characters.
 * 
 * Features:
 * - Displays a sequence of input fields, one per character of the OTP.
 * - Supports configurable input size (number of digits/characters).
 * - Implements Angular ControlValueAccessor for seamless integration with Angular forms.
 * - Provides validation to ensure the OTP input is complete and valid.
 * - Supports keyboard navigation, input, paste, and focus management for a smooth user experience.
 * - Emits changes and touched events for reactive form bindings.
 * 
 * Inputs:
 * - `size: number`
 *    Number of input fields (digits/characters) to display for OTP input.
 * 
 * Usage example:
 * ```html
 * <d-otp-input
 *    [size]="6"
 *    formControlName="otpCode"
 * ></d-otp-input>
 * ```
 */
@Component({
  selector: 'd-otp-input',
  imports: [ReactiveFormsModule],
  template: `
    @for (input of inputs.controls; track $index) {
    <input
      class="aspect-[3/4] w-10 sm:w-12 text-center rounded-md transition-all ease-in ring ring-slate-400 focus:outline-none focus:ring-[var(--mat-sys-primary)]"
      #inputEl
      (focus)="handleFocus($event)"
      (blur)="onTouched?.()"
      (keypress)="handleKeyPress($event, $index)"
      (input)="handleInput()"
      (keydown)="handleKeyDown($event, $index)"
      (paste)="handlePaste($event, $index)"
      [formControl]="$any(input)"
      [attr.autocomplete]="$index === 0 ? 'one-time-code' : null"
      type="text"
      inputmode="numeric"
    />
    }
  `,
  styles: [
    `
      :host {
        @apply flex gap-5 text-xl sm:text-2xl font-medium;
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: OtpInputComponent,
      multi: true,
    },
    {
      provide: NG_VALIDATORS,
      useExisting: OtpInputComponent,
      multi: true,
    },
  ],
})
export class OtpInputComponent {
  size = input<number>(6);
  inputEls = viewChildren<ElementRef<HTMLInputElement>>('inputEl');

  private _scheduledFocus = signal<number | null>(null);

  inputs = this.getFormArray(this.size());

  onChange?: (value: string) => void;
  onTouched?: () => void;

  writeValue(value: string): void {
    // Reset all input values
    this.inputs.setValue(new Array(this.size()).fill(''));
  }

  registerOnChange(fn: any): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: any): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    if (isDisabled) {
      this.inputs.disable();
    } else {
      this.inputs.enable();
    }
  }

  validate(control: AbstractControl<string, string>): ValidationErrors | null {
    if (!control.value || control.value.length < this.size()) {
      return {
        otpInput: 'Value is incorrect',
      };
    }

    return null;
  }

  handleKeyDown(e: KeyboardEvent, idx: number) {
    if (e.key === 'Backspace' || e.key === 'Delete') {
      if (idx > 0) {
        this._scheduledFocus.set(idx - 1);
      }
    }
  }

  // Due to iOS/iPadOS Safari bug/special behavior we are forced to
  // schedule focus transition during keypress/keydown event and only
  // after input event happened - execute the transition
  // otherwise inputs don't get their values filled
  handleInput() {
    this.updateWiredValue();

    if (this._scheduledFocus() != null) {
      this.focusInput(this._scheduledFocus()!);
      this._scheduledFocus.set(null);
    }
  }

  handleKeyPress(e: KeyboardEvent, idx: number) {
    const isDigit = /\d/.test(e.key);

    // Safari fires Cmd + V through keyPress event as well
    // so we need to handle it here and let it through
    if (e.key === 'v' && e.metaKey) {
      return true;
    }

    if (isDigit && idx + 1 < this.size()) {
      // If user inputs digits & we are not on the last input we want
      // to advance the focus
      this._scheduledFocus.set(idx + 1);
    }

    if (isDigit && this.inputs.controls[idx].value) {
      // If user deselects an input which already has a value
      // we want to clear it so that it doesn't have more than 1 digit
      this.inputs.controls[idx].setValue('');
    }

    return isDigit;
  }

  handlePaste(e: ClipboardEvent, idx: number) {
    e.preventDefault();

    if (idx !== 0) {
      // If the target input is not the first one - ignore
      return;
    }

    const pasteData = e.clipboardData?.getData('text');
    const regex = new RegExp(`\\d{${this.size()}}`);

    if (!pasteData || !regex.test(pasteData)) {
      // If there is nothing to be pasted or the pasted data does not
      // comply with the required format - ignore the event
      return;
    }

    for (let i = 0; i < pasteData.length; i++) {
      if (!!this.inputs.controls[i])
        this.inputs.controls[i].setValue(pasteData[i]);
    }

    this.focusInput(this.inputEls.length - 1);
    this.updateWiredValue();
    if (this.onTouched) this.onTouched();
  }

  handleFocus(e: FocusEvent) {
    // Select previously entered value to replace with a new input
    (e.target as HTMLInputElement).select();
  }

  //#region Private Methods
  private getFormArray(size: number): FormArray {
    const arr = [];

    for (let i = 0; i < size; i++) {
      arr.push(new FormControl(''));
    }

    return new FormArray(arr);
  }

  private focusInput(idx: number) {
    // In order not to interfere with the input we setTimeout
    // before advancing the focus
    setTimeout(() => this.inputEls()[idx]?.nativeElement.focus());
  }

  private updateWiredValue() {
    // We want to expose the value as a plain string
    //
    // In order not to interfere with the input we setTimeout
    // before advancing the focus
    setTimeout(() => this.onChange?.(this.inputs.value.join('')));
  }
  //#endregion
}
