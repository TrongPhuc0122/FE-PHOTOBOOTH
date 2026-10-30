import { Component, effect, Input, input, output } from '@angular/core';
import {
  NumericDirective,
  NumericPipe,
  PopoverDirective,
  SelectModule,
} from '@next/d-mat-component';
import { MatMenuModule } from '@angular/material/menu';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { ControlValueAccessor, FormsModule } from '@angular/forms';
import { NumberRangeValue } from '../models/number-range-value';
import { coerceBooleanProperty } from '@angular/cdk/coercion';

@Component({
  selector: 'table-number-range-header',
  imports: [
    MatMenuModule,
    MatIconModule,
    MatFormFieldModule,
    MatSelectModule,
    SelectModule,
    NumericDirective,
    PopoverDirective,
    FormsModule,
  ],
  template: `
    <div
      (blur)="onTouched()"
      class="grid grid-cols-[1fr_20px] items-center gap-1 cursor-pointer"
      (click)="$event.stopPropagation()"
      #menuTrigger="matMenuTrigger"
      [matMenuTriggerFor]="disabled() ? null : menu"
    >
      <span>{{ label() }}</span>
      <mat-icon
        class="scale-75 text-[var(--mat-sys-on-surface-variant)] hover:text-[var(--mat-on-surface)] cursor-pointer"
        >filter_alt
      </mat-icon>

      <mat-menu
        #menu
        d-popover
        [class]="
          ['!rounded-3xl w-52 px-4 py-2 !overflow-visible', panelClass()].join(
            ' '
          )
        "
      >
        <div class="relative w-full">
          <div
            i18n="@@shared.text.from"
            class="absolute -top-2 left-4 text-[var(--mat-sys-outline)] text-xs font-normal bg-[var(--mat-sys-surface-container)] px-1"
          >
            Từ
          </div>
          <div
            i18n="@@shared.text.to"
            class="absolute -top-2 left-1/2 translate-x-2 text-[var(--mat-sys-outline)] text-xs font-normal bg-[var(--mat-sys-surface-container)] px-1"
          >
            Đến
          </div>
          <div
            class="w-full h-12 grid grid-cols-2 divide-x divide-[var(--mat-sys-outline-variant)] px-2 rounded-2xl transition border border-[var(--mat-sys-outline-variant)] hover:border-[var(--mat-sys-primary)] 
                focus-within:ring focus-within:ring-[var(--mat-sys-primary)]/50
                *:focus-within:outline-none *:bg-transparent *:text-lg *:px-4"
          >
            <input
              d-numeric
              #fromInput
              (keydown.enter)="emitRangeValue([fromInput.value, toInput.value])"
              [excludes]="['', null, undefined]"
              [(ngModel)]="value[0]"
              (change)="onChange(value); valueChange.emit($any(value))"
            />
            <input
              d-numeric
              #toInput
              [excludes]="['', null, undefined]"
              (keydown.enter)="emitRangeValue([fromInput.value, toInput.value])"
              [(ngModel)]="value[1]"
              (change)="onChange(value); valueChange.emit($any(value))"
            />
          </div>
        </div>
      </mat-menu>
    </div>
  `,
})
export class TableNumberRangeHeaderComponent implements ControlValueAccessor {
  label = input.required<string>();
  disabled = input<boolean, string | boolean>(false, {
    transform: (value: string | boolean) => coerceBooleanProperty(value),
  });
  panelClass = input<string>('');

  @Input()
  get value(): NumberRangeValue[] {
    return this._value;
  }
  set value(value: [NumberRangeValue, NumberRangeValue]) {
    this.writeValue(value);
  }
  private _value: [NumberRangeValue, NumberRangeValue] = [0, null];

  valueChange = output<[NumberRangeValue, NumberRangeValue]>();
  rangeChange = output<[NumberRangeValue, NumberRangeValue]>();

  onChange = (value: any) => {};
  onTouched = () => {};

  writeValue(value: [NumberRangeValue, NumberRangeValue]): void {
    this._value[0] = value[0];
    this._value[1] = value[1];
  }

  registerOnChange(fn: any): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: any): void {
    this.onTouched = fn;
  }

  protected emitRangeValue(values: (NumberRangeValue | string)[]): void {
    this.rangeChange.emit(
      values.map((v) =>
        v !== undefined && v !== null ? NumericPipe.parseNumeric(v) : v
      ) as [number, number]
    );
  }
}
