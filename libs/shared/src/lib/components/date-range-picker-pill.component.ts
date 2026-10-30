import { coerceBooleanProperty } from '@angular/cdk/coercion';
import { Component, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { DateTimeRangePickerComponent } from '@next/d-mat-component';

@Component({
  selector: 'date-range-picker-pill',
  imports: [MatIconModule, DateTimeRangePickerComponent],
  template: `
    <div class="relative group">
      <mat-icon
        (click)="datePicker.openPanel()"
        class="absolute left-2 top-2 text-[var(--mat-sys-outline-variant)] group-focus-within:text-[var(--mat-sys-primary-container)] cursor-pointer"
      >
        calendar_month
      </mat-icon>
      <d-datetime-range
        #datePicker
        type="calendar"
        enableClearButton="false"
        [triggerClass]="
          'datetimepicker-pill w-full p-2 !ps-10 font-normal focus-within:ring focus-within:ring-[var(--mat-sys-primary)]/50'
        "
        [value]="value() || null"
        [disabled]="disabled()"
        (valueChange)="valueChange.emit($event)"
      ></d-datetime-range>
    </div>
  `,
})
export class DateRangePickerPillComponent {
  value = input<[Date, Date] | null>();
  disabled = input<boolean, string | boolean>(false, {
    transform: (value: string | boolean) => coerceBooleanProperty(value),
  });
  valueChange = output<[Date, Date] | null>();
}
