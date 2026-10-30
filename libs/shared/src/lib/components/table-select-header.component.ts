import { Component, input, output, WritableSignal } from '@angular/core';
import { MatMenuModule } from '@angular/material/menu';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { SelectMenuDirective } from '../directives/select-menu.directive';
import { IOption } from '../models/option';
import { coerceBooleanProperty } from '@angular/cdk/coercion';

@Component({
  selector: 'table-select-header',
  imports: [
    MatMenuModule,
    MatIconModule,
    MatFormFieldModule,
    MatSelectModule,
    SelectMenuDirective,
  ],
  template: `
    <div
      class="grid grid-cols-[1fr_20px] items-center gap-1 cursor-pointer"
      (click)="$event.stopPropagation()"
      #menuTrigger="matMenuTrigger"
      [matMenuTriggerFor]="menu"
      [selectMenu]="select"
    >
      <span>{{ label() }}</span>
      <mat-icon
        class="scale-75 text-[var(--mat-sys-on-surface-variant)] hover:text-[var(--mat-on-surface)] cursor-pointer"
        >filter_alt
      </mat-icon>

      <mat-menu #menu d-popover [class]="'*:!py-0'">
        <mat-form-field>
          <mat-select
            #select
            [value]="selectContext().value()"
            (valueChange)="selectContext().value.set($event)"
            [placeholder]="selectContext().placeholder"
            (selectionChange)="selectionChange.emit(selectContext().value())"
            (closed)="menuTrigger.closeMenu()"
            [multiple]="selectContext().multiple"
          >
            <!--prettier-ignore-->
            @if (enableNullOption()) {
            <mat-option
              [value]="null"
              class="!text-sm"
              i18n="@@shared.label.all"
              >Tất cả</mat-option
            >
            } @for(option of selectContext().optionResource; track option.value)
            {
            <mat-option [value]="option" class="!text-sm">
              {{ option.text }}
            </mat-option>
            }
          </mat-select>
        </mat-form-field>
      </mat-menu>
    </div>
  `,
})
export class TableSelectHeaderComponent {
  label = input.required<string>();
  selectContext = input.required<
    {
      optionResource: IOption[];
      value: WritableSignal<IOption | IOption[] | null>;
      placeholder: string;
      multiple: boolean;
    },
    {
      optionResource: IOption[];
      value: WritableSignal<IOption | IOption[] | null>;
      placeholder?: string;
      multiple: boolean;
    }
  >({
    transform: (context) => ({
      ...context,
      placeholder: context.placeholder || $localize`:@@shared.label.all:Tất cả`,
    }),
  });
  enableNullOption = input<boolean, boolean | string>(true, {
    transform: (v: string | boolean) => coerceBooleanProperty(v),
  });

  selectionChange = output<IOption | IOption[] | null>();
}
