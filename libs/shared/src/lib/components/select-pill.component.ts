import {
  Component,
  contentChild,
  input,
  output,
  TemplateRef,
  WritableSignal,
} from '@angular/core';
import { MatSelectModule } from '@angular/material/select';
import { IOption } from '../models/option';
import { NgTemplateOutlet } from '@angular/common';
import { OptionDirective } from '@next/d-mat-component';
import { coerceBooleanProperty } from '@angular/cdk/coercion';

@Component({
  selector: 'select-pill',
  imports: [MatSelectModule, NgTemplateOutlet],
  template: `
    <mat-select
      class="mat-select-pill focus-within:ring focus-within:ring-[var(--mat-sys-primary)]/50"
      panelClass="!rounded-2xl"
      [placeholder]="selectContext().placeholder"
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

      <!--prettier-ignore-->
      @if (!selectContext().multiple) {
      <mat-option [value]="null">
        <span class="text-sm">Tất cả</span>
      </mat-option>
      }

      <!--prettier-ignore-->
      @for(option of selectContext().optionResource; track option.value) {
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
  styles: ``,
})
export class SelectPillComponent {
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
  disabled = input<boolean, string | boolean>(false, {
    transform: (value: string | boolean) => coerceBooleanProperty(value),
  });

  matSelectTriggerContent = contentChild<
    TemplateRef<{ $implicit: IOption | IOption[] | null }>
  >('matSelectTriggerContent');

  matSelectOptionContent = contentChild(OptionDirective);

  selectionChange = output<IOption | IOption[] | null>();
}
