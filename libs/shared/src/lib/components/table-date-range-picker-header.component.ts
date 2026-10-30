import { Component, input, output } from '@angular/core';
import { DateTimeRangePickerComponent } from '@next/d-mat-component';
import { MatMenuModule } from '@angular/material/menu';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';

@Component({
  selector: 'table-date-range-picker-header',
  imports: [
    MatMenuModule,
    MatIconModule,
    MatFormFieldModule,
    DateTimeRangePickerComponent,
  ],
  template: `
    <div
      class="grid grid-cols-[1fr_20px] items-center gap-1 cursor-pointer"
      (click)="$event.stopPropagation()"
      #menuTrigger="matMenuTrigger"
      [matMenuTriggerFor]="menu"
      (menuOpened)="dtp.openPanel()"
    >
      <span>{{ label() }}</span>
      <mat-icon
        class="scale-75 text-[var(--mat-sys-on-surface-variant)] hover:text-[var(--mat-on-surface)] cursor-pointer"
        >filter_alt
      </mat-icon>

      <mat-menu #menu d-popover [class]="'*:!py-0'">
        <mat-form-field>
          <d-datetime-range
            #dtp
            [value]="value() || null"
            (valueChange)="valueChange.emit($event)"
            (closed)="menuTrigger.closeMenu()"
          ></d-datetime-range>
        </mat-form-field>
      </mat-menu>
    </div>
  `,
})
export class TableDateRangePickerHeaderComponent {
  label = input.required<string>();
  value = input<[Date, Date] | null>();
  valueChange = output<[Date, Date] | null>();
}
