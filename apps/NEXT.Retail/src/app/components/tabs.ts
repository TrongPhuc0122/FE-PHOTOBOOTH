import { coerceNumberProperty } from '@angular/cdk/coercion';
import { CommonModule } from '@angular/common';
import {
  Component,
  contentChild,
  input,
  output,
  TemplateRef,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatTabsModule } from '@angular/material/tabs';

@Component({
  selector: 'tabs',
  imports: [
    MatTabsModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
    MatButtonModule,
    CommonModule,
    MatMenuModule,
  ],
  template: `
    <div
      class="grid grid-cols-[1fr_50px] sm:flex items-center max-w-[calc(100%-8px)]"
    >
      @if (selector()) {
      <section
        class="!h-[49px] sm:!min-w-[300px] lg:!min-w-[500px] lg:max-w-[500px] col-span-2 flex-1 *:w-full *:h-full border-none"
      >
        <ng-container *ngTemplateOutlet="selector() || null"></ng-container>
      </section>
      } @let _tabs = tabs();
      <mat-tab-group
        #tabGroup="matTabGroup"
        mat-stretch-tabs="false"
        mat-align-tabs="start"
        class="sm:!max-w-[calc(100%-500px-100px)] min-w-52"
        [class.min-w-52]="_tabs.length"
        (selectedIndexChange)="selected.emit($event)"
        [selectedIndex]="selectedIndex()"
      >
        @for (tab of _tabs; track $index) {
        <mat-tab>
          <ng-template mat-tab-label>
            <div class="pe-5 text-[var(--mat-sys-primary)]">
              <ng-container
                *ngTemplateOutlet="
                  label() || null;
                  context: { $implicit: tab, index: $index }
                "
              ></ng-container>
            </div>
            <button
              aria-describedby="Remove tab button"
              mat-icon-button
              class="!absolute top-50 -right-6 scale-[0.6]"
              (click)="$event.stopPropagation(); close.emit($index)"
            >
              <mat-icon class="scale-[1.1]">clear</mat-icon>
            </button>
          </ng-template>
        </mat-tab>
        }
      </mat-tab-group>

      <div
        class="py-1 flex-1 border-b border-[var(--mat-sys-on-surface-variant)]"
      >
        <button
          aria-describedby="Add tab button"
          mat-icon-button
          class="mx-2 scale-75"
          (click)="add.emit(); tabGroup.selectedIndex = this.tabs().length - 1"
        >
          <mat-icon>add</mat-icon>
        </button>
      </div>
    </div>

    @let data = _tabs[tabGroup.selectedIndex || 0]; @if (data) {
    <ng-container
      *ngTemplateOutlet="content() || null; context: { $implicit: data }"
    ></ng-container>
    } @else {
    <div class="flex justify-center">
      <h3 class="text-red-500 font-medium p-4 bg-red-100 rounded-lg mt-10">
        Error when rendering tab content!!
      </h3>
    </div>
    }
  `,
  styles: [
    `
      :host {
        @apply h-full flex flex-col;
        --mat-tab-header-divider-color: var(--mat-sys-on-surface-variant);
      }
    `,
  ],
})
export class Tabs {
  selector = contentChild<TemplateRef<any>>('selector');
  content = contentChild<TemplateRef<any>>('content');
  menuContent = contentChild<TemplateRef<any>>('menuContent');
  label = contentChild.required<TemplateRef<any>>('label');
  tabs = input.required<any[]>();
  selectedIndex = input<number, number | string>(0, {
    transform: (v: string | number) => coerceNumberProperty(v),
  });
  selected = output<number>();
  close = output<number>();
  add = output<void>();
}
