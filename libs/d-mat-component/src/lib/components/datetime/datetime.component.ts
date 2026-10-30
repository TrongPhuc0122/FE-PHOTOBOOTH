import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  HostBinding,
  inject,
  input,
  Input,
  output,
  Renderer2,
  viewChild,
} from '@angular/core';
import {
  ControlValueAccessor,
  NgControl,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { MatFormFieldControl } from '@angular/material/form-field';
import {
  DateTimeAdapter,
  DateView,
  OwlDateTimeComponent,
  OwlDateTimeInputDirective,
  OwlDateTimeIntl,
  OwlDateTimeModule,
  OwlNativeDateTimeModule,
} from '@danielmoncada/angular-datetime-picker';
import { map, Subject } from 'rxjs';
import {
  endOfDay,
  format,
  isSameDay,
  parse,
  setDate,
  setHours,
  setMinutes,
  setMonth,
  setSeconds,
} from 'date-fns';
import { coerceBooleanProperty } from '@angular/cdk/coercion';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { isEpochOrInvalidDate } from '../../utils';
import { DMatComponentIntl } from '../../models';
import { DATETIME_INTL } from '../../tokens/d-mat-component-intl-tokens';
import { toSignal } from '@angular/core/rxjs-interop';
import { BreakpointObserver } from '@angular/cdk/layout';

/**
 * Date and time picker component used for selecting calendar dates and/or times.
 *
 * Implements both `ControlValueAccessor` and `MatFormFieldControl` to integrate with Angular forms
 * and Material form field containers.
 *
 * Use the `<d-datetime>` selector in the template.
 *
 * The component can be configured using input properties to control behavior and appearance:
 * - `type`: display mode (`calendar`, `timer`, or `both`)
 * - `yearOnly`, `multiyearOnly`: restrict selection to year or multi-year views
 * - `startView`: initial view (`month`, `year`, `multi-years`)
 * - `readonly`: prevent manual input
 * - `enableClearButton`: show or hide clear button
 * - `restrictToToday`: limit selection to today's date
 * - `formatter`: custom function to format the displayed date
 * - `parser`: custom function to parse input values
 *
 * The component emits a `onDateChange` event when the selected value changes.
 *
 * Example usage via Angular form:
 * ```html
 * <d-datetime
 *   [formControl]="control"
 *   [type]="'both'"
 *   [placeholder]="'Select date and time'"
 * ></d-datetime>
 * ```
 */
@Component({
  selector: 'd-datetime',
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
      [selectMode]="'single'"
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
      class="transition"
      [class]="value && !readonly() ? 'scale-75' : 'scale-0'"
      (click)="value = null; valueChange.emit(null)"
    >
      close
    </mat-icon>
    }

    <owl-date-time
      #dtpicker
      [yearOnly]="yearOnly()"
      [multiyearOnly]="multiyearOnly()"
      [pickerType]="type()"
      [startView]="_startView()"
      (dateSelected)="handleDateTimeSelected($event)"
      (monthSelected)="handleDateTimeSelected($event)"
      (yearSelected)="handleDateTimeSelected($event)"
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
  providers: [
    { provide: MatFormFieldControl, useExisting: DateTimePickerComponent },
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
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DateTimePickerComponent
  implements MatFormFieldControl<Date | null>, ControlValueAccessor
{
  valueChange = output<Date | null>();
  closed = output<void>();

  type = input<'calendar' | 'timer' | 'both'>('calendar');

  yearOnly = input<boolean, string | boolean>(false, {
    transform: (v: string | boolean) => coerceBooleanProperty(v),
  });

  multiyearOnly = input<boolean, string | boolean>(false, {
    transform: (v: string | boolean) => coerceBooleanProperty(v),
  });

  readonly = input<boolean, string | boolean>(false, {
    transform: (v: string | boolean) => coerceBooleanProperty(v),
  });

  clearable = input<boolean, string | boolean>(false, {
    transform: (v: string | boolean) => coerceBooleanProperty(v),
  });

  triggerClass = input<string>('');

  startView = input<'month' | 'year' | 'multi-years'>('month');
  protected _startView = computed(() => {
    if (this.yearOnly()) return DateView.YEAR;

    if (this.multiyearOnly()) return DateView.MULTI_YEARS;

    switch (this.startView()) {
      case 'year':
        return DateView.YEAR;
      case 'month':
        return DateView.MONTH;
      case 'multi-years':
        return DateView.MULTI_YEARS;
    }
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
    OwlDateTimeInputDirective<Date>
  >(OwlDateTimeInputDirective<Date>);
  readonly ngControl = inject(NgControl, {
    self: true,
    optional: true,
  });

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
  get value(): Date | null {
    return this._dateTimeInput()?.value;
  }
  set value(value: Date | string | null) {
    if (typeof value === 'string') {
      value = parse(value, 'dd/MM/yyyy HH:mm:ss', new Date());
    }

    this.writeValue(value);
  }

  static nextId = 0;
  @HostBinding() id = `d-datetime-${DateTimePickerComponent.nextId++}`;

  @Input()
  get placeholder() {
    return (
      this._placeholder ||
      computed(() => {
        switch (this.type()) {
          case 'calendar': {
            if (this.yearOnly()) return 'MM/yyyy';
            else if (this.multiyearOnly()) return 'yyyy';
            else return 'dd/MM/yyyy';
          }
          case 'timer':
            return 'HH:mm';
          case 'both':
            return 'dd/MM/yyyy HH:mm';
          default:
            return 'dd/MM/yyyy';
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
      const isValidDate = !isEpochOrInvalidDate(this.value);
      const violateRequired = this.required && !isValidDate;
      const violateMax =
        !!this.max() && !!this.value && this.value > this.max()!;

      return (
        violateRequired || violateMax || !!this.ngControl?.control?.invalid
      );
    }

    return false;
  }

  controlType?: string | undefined = 'd-datetime';
  autofilled?: boolean | undefined;

  onChange: (obj: Date | null) => void = () => {};
  onTouched: () => void = () => {};

  dateTimeFilter = (d: Date | null): boolean => {
    if (this.readonly()) {
      return isSameDay(d!, this.value as Date);
    } else return true;
  };

  private _latestEmittedValue: Date | null = null;

  constructor() {
    if (this.ngControl != null) {
      this.ngControl.valueAccessor = this;
    }

    effect(() => {
      this.configudateDateTimeAdapter();
      if (this.formatter()) this._dateTimeAdapter.format = this.formatter()!;
      if (this.parser()) this._dateTimeAdapter.parse = this.parser()!;
    });

    this.valueChange.subscribe((value) => (this._latestEmittedValue = value));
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

  writeValue(value: Date | null): void {
    setTimeout(() => {
      this._dateTimeInput().value = value;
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

  openPanel(delay: number = 100): void {
    setTimeout(() => this._dateTimePicker()?.open(), delay);
  }

  //This callback runs before the handleDateTimeChange
  protected handleDateTimeSelected(
    event: Date,
    closePicker: boolean = false
  ): void {
    const normalizedDate = this.normalizeDate(event);

    if (normalizedDate.getTime() != this._latestEmittedValue?.getTime()) {
      this.onChange(normalizedDate);
      this.valueChange.emit(normalizedDate);
    }

    closePicker && this._dateTimePicker()?.close();
  }

  //This callback runs after the handleDateTimeSelected
  protected handleDateTimeChange(event: any) {
    const normalizedDate = this.normalizeDate(event.value);
    const isSameAsLatestEmittedValue =
      normalizedDate?.getTime() === this._latestEmittedValue?.getTime();

    if (isSameAsLatestEmittedValue) return;

    const isEpochTime = normalizedDate.getTime() === new Date(0).getTime();

    if (isEpochTime) {
      this.onChange(null);
      this.valueChange.emit(null);
      return;
    }

    this.onChange(normalizedDate);
    this.valueChange.emit(normalizedDate);
  }

  //#region Private methods
  private normalizeDate(date: Date): Date {
    if (this.yearOnly())
      return setDate(setHours(setMinutes(setSeconds(date, 0), 0), 0), 1);
    if (this.multiyearOnly())
      return setMonth(
        setDate(setHours(setMinutes(setSeconds(date, 0), 0), 0), 1),
        0
      );

    switch (this.type()) {
      case 'calendar':
        return setHours(setMinutes(setSeconds(date, 0), 0), 0);
      case 'timer':
        return setMonth(setDate(setSeconds(date, 0), 1), 0);
      case 'both':
        return setSeconds(date, 0);
    }
  }

  private configudateDateTimeAdapter(): void {
    if (this.yearOnly()) {
      this._dateTimeAdapter.format = (
        date: Date,
        displayFormat: string
      ): string => (!!date ? format(date, 'MM/yyyy') : '');
      this._dateTimeAdapter.parse = (
        value: any,
        parseFormat: any
      ): Date | null => {
        try {
          value = value.trim();
          return new RegExp(/^(\d{1,2})\/(\d{4})$/).test(value)
            ? parse(value, 'MM/yyyy', new Date())
            : null;
        } catch {
          return null;
        }
      };

      return;
    }

    if (this.multiyearOnly()) {
      this._dateTimeAdapter.format = (
        date: Date,
        displayFormat: string
      ): string => (!!date ? format(date, 'yyyy') : '');
      this._dateTimeAdapter.parse = (
        value: any,
        parseFormat: any
      ): Date | null => {
        try {
          value = value.trim();
          return new RegExp(/^(\d{4})$/).test(value)
            ? parse(value, 'yyyy', new Date())
            : null;
        } catch {
          return null;
        }
      };

      return;
    }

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
      case 'both': {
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
    }
  }
  //#endregion

  ngOnDestroy() {
    this.stateChanges.complete();
  }
}
