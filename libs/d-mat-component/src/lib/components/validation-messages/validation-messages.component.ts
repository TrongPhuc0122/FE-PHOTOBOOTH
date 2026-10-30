import { Component, inject, input } from '@angular/core';
import { VALIDATION_MESSAGES } from '../../tokens';
import { MatFormField } from '@angular/material/form-field';
import { DMatComponentIntl } from '../../models';
import { VALIDATION_MESSAGES_INTL } from '../../tokens/d-mat-component-intl-tokens';

/**
 * Component that displays validation error messages inside a `mat-error` element.
 *
 * It works with an Angular form control and a label to generate user-friendly
 * validation messages based on the control's validation errors.
 *
 * This component can also use the `VALIDATION_MESSAGES` injection token to
 * receive additional custom validation tokens, allowing extension of supported
 * error types and their corresponding messages.
 *
 * Inputs:
 * - `label`: The label or name of the form control to include in error messages.
 * - `control`: The Angular `FormControl` to observe for validation errors.
 *
 * Usage example:
 * ```html
 * <mat-form-field>
 *   <input matInput [formControl]="emailControl" />
 *   <mat-error d-validation-messages [label]="'Email'" [control]="emailControl"></mat-error>
 * </mat-form-field>
 * ```
 *
 * To provide additional validation messages globally, register the injection token:
 * ```ts
 * const VALIDATION = [
 *    { error: 'customError', errorMessage: 'Custom error occurred.' },
 *    { pattern: /^[a-z]+$/, errorMessage: 'Only lowercase letters allowed.' },
 * ];
 * providers: [
 *   { provide: VALIDATION_MESSAGES, useValue: VALIDATION },
 * ]
 * ```
 */
@Component({
  selector: 'mat-error[d-validation-messages]',
  template: `
    @let control = matFormFieldControl;
    <ul class="-mt-4">
      @for (error of nonPatternNativeValidations; track error) {
        @if (control?.hasError(error)) {
          <li>
            {{ $any(validationMessagesIntl)[error](control?.errors?.[error], label()) }}
          </li>
        }
      }
      @for (validation of nonPatternInjectedValidations; track validation.error) {
        @if (control?.hasError(validation.error!)) {
          <li>{{ label() }} {{ validation.errorMessage }}</li>
        }
      }
    </ul>

    @if (control?.hasError('pattern')) {
      @if (getPatternErrors().length > 1) {
        {{ label() }}:
        <ul class="ml-1 mb-0">
          @for (error of getPatternErrors(); track error) {
            <li>- {{ error }}</li>
          }
        </ul>
      } @else {
        {{ label() }} {{ getPatternErrors()[0] }}
      }
    }
  `,
  providers: [
    {
      provide: VALIDATION_MESSAGES_INTL,
      useFactory: (intl: DMatComponentIntl) =>
        intl.getIntl('validationMessages'),
      deps: [DMatComponentIntl],
    },
  ],
})
export class ValidationMessages {
  label = input<string>('*');
  private readonly matFormField = inject(MatFormField, { optional: true });
  protected readonly validationMessagesIntl = inject(VALIDATION_MESSAGES_INTL);
  protected readonly validationMessages = inject(VALIDATION_MESSAGES, { optional: true });

  get matFormFieldControl() {
    return this.matFormField?._control?.ngControl?.control;
  }

  get nonPatternNativeValidations(): string[] {
    return [
      'required',
      'requiredMatch',
      'email',
      'owlDateTimeParse',
      'owlDateTimeRange',
      'dateTimeMinRange',
      'dateTimeMaxRange',
      'dateTimeRange',
      'maxlength',
      'min',
      'validatePhoneNumber',
      'emptyArray',
    ];
  }

  get nonPatternInjectedValidations() {
    return (this.validationMessages || []).filter(v => v.error);
  }

  getPatternErrors(): string[] {
    const control = this.matFormFieldControl;
    if (!control) return [];

    return (this.validationMessages || [])
      .filter(m => !!m.pattern)
      .filter(p =>
        !p.pattern?.test(control.value) &&
        control.errors?.['pattern']?.requiredPattern?.includes(
          `${p.pattern}`.slice(1, -1)
        )
      )
      .map(p => p.errorMessage);
  }
}
