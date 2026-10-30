import {
  Component,
  input,
  output,
  signal,
  WritableSignal,
} from '@angular/core';
import { Observable } from 'rxjs';
import { SelectModule } from '@next/d-mat-component';
import { MatMenuModule } from '@angular/material/menu';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { IOption } from '../models/option';

@Component({
  selector: 'table-select-search-header',
  imports: [
    MatMenuModule,
    MatIconModule,
    MatFormFieldModule,
    MatSelectModule,
    SelectModule,
  ],
  template: `
    <div
      class="grid grid-cols-[1fr_20px] items-center gap-1 cursor-pointer"
      (click)="$event.stopPropagation()"
      #menuTrigger="matMenuTrigger"
      [matMenuTriggerFor]="menu"
      (menuOpened)="select.openPanel()"
    >
      <span>{{ label() }}</span>
      <mat-icon
        class="scale-75 text-[var(--mat-sys-on-surface-variant)] hover:text-[var(--mat-on-surface)] cursor-pointer"
        >filter_alt
      </mat-icon>

      <mat-menu #menu d-popover [class]="'*:!py-0'">
        <mat-form-field>
          <mat-select
            d-select
            #select="dSelect"
            [options]="selectContext().optionResource"
            (optionsUpdated)="displayOptions.set($event)"
            [value]="selectContext().value()"
            (valueChange)="selectContext().value.set($event)"
            filterKey="text"
            validatorKey="value"
            [placeholder]="selectContext().placeholder"
            (selectionChange)="selectionChange.emit(selectContext().value())"
            (closed)="menuTrigger.closeMenu()"
            [multiple]="selectContext().multiple"
          >
            <mat-option>
              <d-select-search-input
                i18n-placeholder="@@shared.placeholder.search"
                placeholder="Tìm kiếm"
                (clear)="
                  selectContext().value.set(
                    selectContext().multiple ? [] : null
                  );
                  selectionChange.emit(null)
                "
                clearTriggerVisibleOn="option-selected"
              >
                <mat-icon dSelectClear class="scale-75 !mr-0">clear </mat-icon>

                <!--prettier-ignore-->
                <div
                  dSelectNotFound
                  class="flex items-center px-4 min-h-12 text-[var(--mat-sys-outline)]"
                  i18n="@@shared.message.noEntriesFound"
                >Không tìm thấy dữ liệu</div>
              </d-select-search-input>
            </mat-option>

            @for(option of displayOptions(); track option.value) {
            <mat-option [value]="option">{{ option.text }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
      </mat-menu>
    </div>
  `,
})
export class TableSelectSearchHeaderComponent {
  label = input.required<string>();
  selectContext = input.required<
    {
      optionResource: (
        startsWith: string | null,
        page: number
      ) => Observable<IOption[]>;
      value: WritableSignal<IOption | IOption[] | null>;
      placeholder: string;
      multiple: boolean;
    },
    {
      optionResource: (
        startsWith: string | null,
        page: number
      ) => Observable<IOption[]>;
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

  protected displayOptions = signal<IOption[]>([]);

  selectionChange = output<IOption | IOption[] | null>();
}
