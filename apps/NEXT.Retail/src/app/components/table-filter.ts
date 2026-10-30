import { coerceBooleanProperty } from '@angular/cdk/coercion';
import { Component, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ParamKey, ParamKeyTrans } from '../models/shared/param-key';

@Component({
  selector: 'table-filter',
  imports: [MatIconModule],
  template: `
    @for (filter of filters(); track filter.key) {
    <div
      class="flex items-center gap-2 rounded-full p-2 px-4
        bg-[var(--mat-sys-surface-container)] hover:bg-[var(--mat-sys-surface-container-high)] transition-all"
    >
      <div class="flex gap-2 divide-x divide-[var(--mat-sys-outline-variant)]">
        <div class="font-medium">{{ ParamKeyTrans[filter.key] }}</div>
        <div class="pl-2">{{ filter.value }}</div>
      </div>

      @if (removable()) {
      <button
        class="relative inline-flex items-center justify-center text-[var(--mat-sys-on-surface-variant)]
          after:block after:absolute after:rounded-full after:p-3
          after:bg-[var(--mat-sys-on-surface-variant)] after:opacity-0 hover:after:opacity-[0.08] after:transition-all"
        aria-describedby="Remove filter button"
        (click)="remove.emit(filter)"
      >
        <mat-icon class="text-lg/none !w-[18px] !h-[18px]">cancel</mat-icon>
      </button>
      }
    </div>
    }
  `,
  styles: [
    `
      :host {
        @apply flex gap-1 flex-wrap text-sm;
      }
    `,
  ],
})
export class TableFilter {
  filters = input.required<{ key: ParamKey; value: string; ref: unknown }[]>();
  removable = input<boolean, boolean | string>(false, {
    transform: (v: string | boolean) => coerceBooleanProperty(v),
  });
  remove = output<{ key: ParamKey; value: string; ref: unknown }>();

  ParamKeyTrans = ParamKeyTrans;
}
