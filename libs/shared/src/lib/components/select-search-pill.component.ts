import {
  Component,
  contentChild,
  input,
  output,
  signal,
  TemplateRef,
  WritableSignal,
} from '@angular/core';
import { MatSelectModule } from '@angular/material/select';
import { OptionDirective, SelectModule } from '@next/d-mat-component';
import { IOption } from '../models/option';
import { Observable } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { coerceBooleanProperty } from '@angular/cdk/coercion';
import { NgTemplateOutlet } from '@angular/common';

@Component({
  selector: 'select-search-pill',
  imports: [MatSelectModule, SelectModule, MatIconModule, NgTemplateOutlet],
  template: `
    <mat-select
      d-select
      [options]="selectContext().optionResource"
      class="mat-select-pill focus-within:ring ring-[var(--mat-sys-primary)]/50"
      [placeholder]="selectContext().placeholder"
      filterKey="text"
      validatorKey="value"
      [panelClass]="'!rounded-xl scrollbar-none'"
      (optionsUpdated)="displayOptions.set($event)"
      [value]="selectContext().value()"
      (valueChange)="selectContext().value.set($event)"
      (selectionChange)="selectionChange.emit(selectContext().value())"
      [multiple]="selectContext().multiple"
      [disabled]="disabled()"
    >
      @if (matSelectTriggerContent()) {
      <mat-select-trigger>
        <ng-container
          *ngTemplateOutlet="
            matSelectTriggerContent() || null;
            context: { $implicit: selectContext().value() }
          "
        ></ng-container>
      </mat-select-trigger>
      }

      <mat-option>
        <d-select-search-input
          placeholder="Tìm kiếm"
          clearTriggerVisibleOn="option-selected"
          (clear)="
            selectContext().value.set(selectContext().multiple ? [] : null);
            selectionChange.emit(selectContext().value())
          "
        >
          <mat-icon dSelectClear class="cursor-pointer !mr-0 scale-75"
            >clear
          </mat-icon>
        </d-select-search-input>
      </mat-option>

      @for(option of displayOptions(); track option.value) {
      <mat-option [value]="option" class="!text-sm">
        @let optionContent = matSelectOptionContent(); @if (optionContent) {
        <ng-container
          *ngTemplateOutlet="
            optionContent.templateRef;
            context: { $implicit: option }
          "
        ></ng-container>
        } @else {
        {{ option.text }}
        }
      </mat-option>
      }
    </mat-select>
  `,
})
export class SelectSearchPillComponent {
  selectContext = input.required<
    {
      optionResource:
        | ((startsWith: string | null, page: number) => Observable<IOption[]>)
        | IOption[];
      value: WritableSignal<IOption | IOption[] | null>;
      placeholder: string;
      multiple: boolean;
    },
    {
      optionResource:
        | ((startsWith: string | null, page: number) => Observable<IOption[]>)
        | IOption[];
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

  disabled = input<boolean, boolean | string>(false, {
    transform: (v: boolean | string) => coerceBooleanProperty(v),
  });

  selectionChange = output<IOption | IOption[] | null>();

  matSelectTriggerContent = contentChild<
    TemplateRef<{ $implicit: IOption | IOption[] | null }>
  >('matSelectTriggerContent');

  matSelectOptionContent = contentChild(OptionDirective);

  protected displayOptions = signal<IOption[]>([]);
}
