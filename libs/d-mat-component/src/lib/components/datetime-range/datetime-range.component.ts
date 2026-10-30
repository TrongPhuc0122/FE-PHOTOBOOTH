import {
  coerceBooleanProperty,
  coerceNumberProperty,
} from '@angular/cdk/coercion';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  HostBinding,
  inject,
  Input,
  input,
  output,
  Renderer2,
  viewChild,
} from '@angular/core';
import {
  AbstractControl,
  ControlValueAccessor,
  NgControl,
  ReactiveFormsModule,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { MatFormFieldControl } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import {
  DateTimeAdapter,
  DateView,
  OwlDateTimeComponent,
  OwlDateTimeInputDirective,
  OwlDateTimeIntl,
  OwlDateTimeModule,
  OwlNativeDateTimeModule,
} from '@danielmoncada/angular-datetime-picker';
import {
  differenceInDays,
  endOfDay,
  format,
  isValid,
  parse,
  setDate,
  setHours,
  setMinutes,
  setMonth,
  setSeconds,
} from 'date-fns';
import { map, Subject } from 'rxjs';
import { isEpochOrInvalidDate } from '../../utils';
import { DATETIME_INTL } from '../../tokens/d-mat-component-intl-tokens';
import { DMatComponentIntl } from '../../models';
import { BreakpointObserver } from '@angular/cdk/layout';
import { toSignal } from '@angular/core/rxjs-interop';

/**
 * Component for selecting a date and time range.
 *
 * Implements both `ControlValueAccessor` and `MatFormFieldControl` to work with Angular forms
 * and Material form fields.
 *
 * Use the `<d-datetime-range>` selector in the template.
 *
 * The component accepts the following input properties to customize its behavior:
 * - `type`: selection mode (`calendar`, `timer`, or `both`)
 * - `startView`: initial view of the picker (`month`, `year`, or `multi-years`)
 * - `readonly`: disables user input
 * - `enableClearButton`: toggles clear button visibility
 * - `maxRange`, `minRange`: limits the number of days between the start and end dates
 * - `restrictToToday`: restricts selection to the current date
 * - `formatter`: optional function to format the displayed date
 * - `parser`: optional function to parse the input value
 *
 * Emits an `onDateChange` event when the date range is changed.
 *
 * The bound value is a tuple `[startDate, endDate]` or `null`.
 *
 * Example usage:
 * ```html
 * <d-datetime-range
 *   [formControl]="rangeControl"
 *   [type]="'both'"
 *   [maxRange]="7"
 *   [placeholder]="'Select date range'"
 * ></d-datetime-range>
 * ```
 */
@Component({
  selector: 'd-datetime-range',
  imports: [
    OwlDateTimeModule,
    OwlNativeDateTimeModule,
    MatInputModule,
    MatIconModule,
    ReactiveFormsModule,
  ],
  template: `
    <input
      #dtInput
      matInput
      [class]="triggerClass()"
      [owlDateTime]="dtpicker"
      [owlDateTimeTrigger]="dtpicker"
      [selectMode]="'range'"
      [readonly]="readonly()"
      [placeholder]="placeholder"
      [max]="max()"
      [disabled]="disabled"
      [required]="required"
      [owlDateTimeFilter]="dateTimeFilter"
      (focusin)="onFocusIn($event)"
      (focusout)="onFocusOut($event)"
      (dateTimeChange)="handleDateTimeChange($event)"
    />

    @if (clearable()) {
    <mat-icon
      matSuffix
      class="transition-all hover:scale-75"
      [class]="value && !readonly() ? 'scale-[0.7]' : 'scale-0'"
      (click)="value = null; valueChange.emit(null)"
    >
      close
    </mat-icon>
    }

    <owl-date-time
      #dtpicker
      [pickerType]="type()"
      [startView]="_startView()"
      (afterPickerClosed)="closed.emit()"
      [pickerMode]="pickerMode()"
    ></owl-date-time>
  `,
  styles: [
    `
      :host {
        @apply flex items-center;
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: MatFormFieldControl, useExisting: DateTimeRangePickerComponent },
    {
      provide: DATETIME_INTL,
      useFactory: (intl: DMatComponentIntl) => intl.getIntl('datetime'),
      deps: [DMatComponentIntl],
    },
    {
      provide: OwlDateTimeIntl,
      useFactory: (intl: DMatComponentIntl) => intl.getIntl('datetime'),
      deps: [DMatComponentIntl],
    },
  ],
})
export class DateTimeRangePickerComponent
  implements MatFormFieldControl<[Date, Date] | null>, ControlValueAccessor
{
  closed = output<void>();
  valueChange = output<[Date, Date] | null>();

  type = input<'calendar' | 'timer' | 'both'>('calendar');

  readonly = input<boolean, string | boolean>(false, {
    transform: (v: string | boolean) => coerceBooleanProperty(v),
  });

  clearable = input<boolean, string | boolean>(false, {
    transform: (v: string | boolean) => coerceBooleanProperty(v),
  });

  triggerClass = input<string>('');

  startView = input<'month' | 'year' | 'multi-years'>('month');
  protected _startView = computed(() => {
    switch (this.startView()) {
      case 'year':
        return DateView.YEAR;
      case 'month':
        return DateView.MONTH;
      case 'multi-years':
        return DateView.MULTI_YEARS;
    }
  });

  maxRange = input<number | null, number | string>(null, {
    transform: (v: number | string) => {
      const value = coerceNumberProperty(v);
      if (value < 1) {
        throw new Error(
          'DateTimeRangePickerComponent maxRange must be greater than 0'
        );
      }

      if (this.minRange() && this.minRange()! > value) {
        throw new Error(
          'DateTimeRangePickerComponent maxRange must be greater than minRange'
        );
      }

      return value;
    },
  });

  minRange = input<number | null, number | string>(null, {
    transform: (v: number | string) => {
      const value = coerceNumberProperty(v);
      if (value < 1) {
        throw new Error(
          'DateTimeRangePickerComponent minRange must be greater than 0'
        );
      }

      if (this.maxRange() && this.maxRange()! > value) {
        throw new Error(
          'DateTimeRangePickerComponent minRange must be smaller than maxRange'
        );
      }

      return value;
    },
  });

  max = input<Date | null, string | boolean>(null, {
    transform: (v: string | boolean) =>
      coerceBooleanProperty(v) ? endOfDay(new Date()) : null,
    alias: 'restrictToToday',
  });

  formatter = input<(date: Date, displayFormat: string) => string>();

  parser = input<(value: any, parseFormat: any) => Date | null>();

  private readonly _renderer = inject(Renderer2);
  private readonly _dateTimeAdapter = inject(DateTimeAdapter<Date>);
  private readonly _elementRef = inject(ElementRef);
  private readonly _dateTimePicker = viewChild<OwlDateTimeComponent<Date>>(
    OwlDateTimeComponent<Date>
  );
  private readonly _dateTimeInput = viewChild.required<
    OwlDateTimeInputDirective<Date | null>
  >(OwlDateTimeInputDirective<Date | null>);

  readonly ngControl = inject(NgControl, { self: true, optional: true });

  pickerMode = toSignal(
    inject(BreakpointObserver)
      .observe('(min-width: 640px)')
      .pipe(map((e) => (e.matches ? 'popup' : 'dialog'))),
    { initialValue: 'popup' }
  );

  stateChanges = new Subject<void>();

  touched: boolean = false;

  focused: boolean = false;

  @Input()
  get value(): [Date, Date] | null {
    return this._dateTimeInput()?.values as [Date, Date];
  }
  set value(value: [Date, Date] | string | null) {
    if (typeof value === 'string') {
      if (value.includes(' - ')) {
        const firstDate = parse(
          value.split(' - ')[0],
          'dd/MM/yyyy HH:mm:ss',
          new Date()
        );
        const secondDate = parse(
          value.split(' - ')[1],
          'dd/MM/yyyy HH:mm:ss',
          new Date()
        );

        value =
          isValid(firstDate) && isValid(secondDate)
            ? [firstDate, secondDate]
            : null;
      } else value = null;
    }

    this.writeValue(value);
  }

  static nextId = 0;
  @HostBinding()
  id = `d-datetime-range-${DateTimeRangePickerComponent.nextId++}`;

  @Input()
  get placeholder() {
    return (
      this._placeholder ||
      computed(() => {
        switch (this.type()) {
          case 'calendar':
            return 'dd/MM/yyyy - dd/MM/yyyy';
          case 'timer':
            return 'HH:mm - HH:mm';
          case 'both':
            return 'dd/MM/yyyy HH:mm - dd/MM/yyyy HH:mm';
          default:
            return 'dd/MM/yyyy - dd/MM/yyyy';
        }
      })()
    );
  }
  set placeholder(value: string) {
    this._placeholder = value;
    this.stateChanges.next();
  }
  private _placeholder: string | null = null;

  get empty(): boolean {
    return !this._dateTimeInput().elementRef.nativeElement.value;
  }

  @HostBinding('class.floating')
  get shouldLabelFloat() {
    return this.focused || !this.empty;
  }

  @Input('aria-describedby') userAriaDescribedBy = '';

  @Input({ transform: booleanAttribute })
  get required() {
    return (
      this._required ||
      !!this.ngControl?.control?.hasValidator(Validators.required)
    );
  }
  set required(req: boolean) {
    this._required = req;
    this.required
      ? this.ngControl?.control?.addValidators(Validators.required)
      : this.ngControl?.control?.removeValidators(Validators.required);

    this.stateChanges.next();
  }
  private _required: boolean = false;

  @Input({ transform: booleanAttribute })
  get disabled() {
    return this._disabled;
  }
  set disabled(req: boolean) {
    this._disabled = req;
    this.setDisabledState(this._disabled);
  }
  private _disabled: boolean = false;

  get errorState(): boolean {
    if (this.touched || this.ngControl?.control?.touched) {
      const [from, to] = this.value || [];

      const isValidDate =
        !isEpochOrInvalidDate(from) && !isEpochOrInvalidDate(to);

      const violateRequired = this.required && !isValidDate;

      const violateRange = this.isInvalidRange(this.value);

      const range = this.getDateRange(this.value);

      if (range < 0) return violateRequired || violateRange;

      const violateMaxRange = !!this.maxRange() && range > this.maxRange()!;
      const violateMinRange = !!this.minRange() && range < this.minRange()!;

      return (
        violateRequired ||
        violateMaxRange ||
        violateMinRange ||
        violateRange ||
        !!this.ngControl?.control?.invalid
      );
    }

    return false;
  }

  controlType?: string | undefined = 'd-datetime-range';
  autofilled?: boolean | undefined;

  onChange: (obj: [Date, Date] | null) => void = () => {};
  onTouched: () => void = () => {};

  dateTimeFilter = (d: Date | null): boolean => {
    return !this.readonly();
  };

  private _latestEmittedValue: [Date, Date] | null = null;

  constructor() {
    if (this.ngControl != null) {
      this.ngControl.valueAccessor = this;
    }

    effect(() => {
      this.configurateDateTimeAdapter();
      if (this.formatter()) this._dateTimeAdapter.format = this.formatter()!;
      if (this.parser()) this._dateTimeAdapter.parse = this.parser()!;
    });

    effect(() => {
      this.minRange()
        ? this.ngControl?.control?.addValidators(this.minRangeValidator())
        : this.ngControl?.control?.removeValidators(this.minRangeValidator());
      this.stateChanges.next();
    });

    effect(() => {
      this.maxRange()
        ? this.ngControl?.control?.addValidators(this.maxRangeValidator())
        : this.ngControl?.control?.removeValidators(this.maxRangeValidator());
      this.stateChanges.next();
    });

    this.valueChange.subscribe((value) => (this._latestEmittedValue = value));
  }

  ngOnInit(): void {
    this.ngControl?.control?.addValidators(this.dateRangeValidator());
  }

  ngDoCheck() {
    if (this.touched) {
      return;
    }
    if (this.ngControl?.control?.touched) {
      this.touched = true;
      this.onTouched();
      this.stateChanges.next();
    }
  }

  setDescribedByIds(ids: string[]): void {
    this._elementRef.nativeElement.setAttribute(
      'aria-describedby',
      ids.join(' ')
    );
  }

  onContainerClick(event: MouseEvent): void {
    this._dateTimePicker()?.open();
    this.touched = true;
    this.onTouched();
    this.stateChanges.next();
  }

  onFocusIn(event: FocusEvent) {
    if (!this.focused) {
      this.focused = true;
      this.stateChanges.next();
    }
  }

  onFocusOut(event: FocusEvent) {
    if (
      !this._elementRef.nativeElement.contains(event.relatedTarget as Element)
    ) {
      this.touched = true;
      this.focused = false;
      this.onTouched();
      this.stateChanges.next();
    }
  }

  writeValue(value: [Date, Date] | null): void {
    setTimeout(() => {
      this._dateTimeInput().values = value as any;
      this.stateChanges.next();
    });
  }

  registerOnChange(fn: any): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: any): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this._renderer.setProperty(
      this._elementRef.nativeElement,
      'disabled',
      isDisabled
    );

    isDisabled
      ? this.ngControl?.control?.disable()
      : this.ngControl?.control?.enable();

    this.stateChanges.next();
  }

  protected handleDateTimeChange(event: any) {
    const from = this.normalizeDate(event.value[0]);
    const to = this.normalizeDate(event.value[1]);

    const isSameAsLatestEmittedValue =
      from?.getTime() === this._latestEmittedValue?.[0]?.getTime() &&
      to?.getTime() === this._latestEmittedValue?.[1]?.getTime();

    if (isSameAsLatestEmittedValue) return;

    const isEpochOrInvalidTime =
      isEpochOrInvalidDate(from) || isEpochOrInvalidDate(to);

    const isValidRange = !this.isInvalidRange(event.value);

    if (isEpochOrInvalidTime) return this.emitValue(null);

    if (isValidRange) this.emitValue([from, to]);
  }

  openPanel(delay: number = 100): void {
    setTimeout(() => this._dateTimePicker()?.open(), delay);
  }

  ngOnDestroy() {
    this.stateChanges.complete();
  }

  //#region Private methods
  private emitValue(value: [Date, Date] | null): void {
    this.onChange(value);
    this.valueChange.emit(value);

    this.stateChanges.next();
  }

  private normalizeDate(date: Date): Date {
    switch (this.type()) {
      case 'calendar':
        return setHours(setMinutes(setSeconds(date, 0), 0), 0);
      case 'timer':
        return setMonth(setDate(setSeconds(date, 0), 1), 0);
      case 'both':
        return setSeconds(date, 0);
    }
  }

  private configurateDateTimeAdapter(): void {
    switch (this.type()) {
      case 'calendar': {
        this._dateTimeAdapter.format = (
          date: Date,
          displayFormat: string
        ): string => (!!date ? format(date, 'dd/MM/yyyy') : '');
        this._dateTimeAdapter.parse = (
          value: any,
          parseFormat: any
        ): Date | null => {
          try {
            value = value.trim();
            return new RegExp(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/).test(value)
              ? parse(value, 'dd/MM/yyyy', new Date())
              : null;
          } catch {
            return null;
          }
        };
        break;
      }
      case 'timer': {
        this._dateTimeAdapter.format = (
          date: Date,
          displayFormat: string
        ): string => (!!date ? format(date, 'HH:mm') : '');
        this._dateTimeAdapter.parse = (
          value: any,
          parseFormat: any
        ): Date | null => {
          try {
            value = value.trim();
            const timeStr = value.split(' ')[1];
            return new RegExp(/^(\d{1,2})\:(\d{2})$/).test(timeStr)
              ? parse(timeStr, 'HH:mm', new Date())
              : null;
          } catch {
            return null;
          }
        };
        break;
      }
      case 'both':
        {
          this._dateTimeAdapter.format = (
            date: Date,
            displayFormat: string
          ): string => (!!date ? format(date, 'dd/MM/yyyy HH:mm') : '');
          this._dateTimeAdapter.parse = (
            value: any,
            parseFormat: any
          ): Date | null => {
            try {
              value = value.trim();
              return new RegExp(
                /^(\d{1,2})\/(\d{1,2})\/(\d{4})\s(\d{1,2}):(\d{2})$/
              ).test(value)
                ? parse(value, 'dd/MM/yyyy HH:mm', new Date())
                : null;
            } catch {
              return null;
            }
          };
        }

        if (!!this.formatter()) {
          this._dateTimeAdapter.format = this.formatter()!;
        }

        if (!!this.parser()) {
          this._dateTimeAdapter.parse = this.parser()!;
        }
    }

    if (!!this.formatter()) {
      this._dateTimeAdapter.format = this.formatter()!;
    }

    if (!!this.parser()) {
      this._dateTimeAdapter.parse = this.parser()!;
    }
  }

  private maxRangeValidator(): ValidatorFn {
    return (control: AbstractControl): { [key: string]: any } | null => {
      const range = this.getDateRange(control.value);

      if (range < 0) return null;

      const invalid = range > this.maxRange()!;

      return invalid
        ? {
            dateTimeMaxRange: {
              requiredRange: this.maxRange(),
              actualRange: range,
            },
          }
        : null;
    };
  }

  private minRangeValidator(): ValidatorFn {
    return (control: AbstractControl): { [key: string]: any } | null => {
      const range = this.getDateRange(control.value);

      if (range < 0) return null;

      const invalid = range < this.minRange()!;

      return invalid
        ? {
            dateTimeMinRange: {
              requiredRange: this.minRange(),
              actualRange: range,
            },
          }
        : null;
    };
  }

  private dateRangeValidator(): ValidatorFn {
    return (control: AbstractControl): { [key: string]: any } | null => {
      return this.isInvalidRange(control.value)
        ? {
            dateTimeRange: true,
          }
        : null;
    };
  }

  private isInvalidRange(value: any): boolean {
    if (
      Array.isArray(value) &&
      value.length &&
      value.every((v) => v instanceof Date && !isEpochOrInvalidDate(v))
    ) {
      const [from, to] = value;

      return from.getTime() > to.getTime();
    }

    return false;
  }

  private getDateRange(value: any): number {
    if (
      Array.isArray(value) &&
      value.length &&
      value.every((v) => v instanceof Date && !isEpochOrInvalidDate(v))
    ) {
      const [from, to] = value;

      //Tính thêm cả 2 ngày đầu cuối nên + 1
      const range = differenceInDays(to, from) + 1;
      return range;
    }

    return -1;
  }
  //#endregion
}
