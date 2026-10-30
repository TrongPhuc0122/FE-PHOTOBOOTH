import {
  ChangeDetectionStrategy,
  Component,
  input,
  output,
} from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
  OptionDirective,
  SelectSearchComponent,
  ValidationMessages,
} from '@next/d-mat-component';
import { Observable } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { AuthorizeDirective } from '@next.client/shared';
import { MatDialogRef } from '@angular/material/dialog';

@Component({
  selector: 'dynamic-select-search',
  imports: [
    SelectSearchComponent,
    ReactiveFormsModule,
    OptionDirective,
    AuthorizeDirective,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    ValidationMessages,
  ],
  template: `
    <mat-form-field [class]="classList()" class="w-full">
      @if (label()) {
      <mat-label>{{ label() }}</mat-label>
      }
      <d-select-search
        [options]="options()"
        filterKey="text"
        validatorKey="value"
        [formControl]="$any(control())"
        (selectionChange)="selectionChange.emit($event)"
      >
        <ng-container *dOption="let option">
          {{ option.text }}

          <button
            [authBy]="requriedRolesToMofidy()"
            type="button"
            mat-icon-button
            aria-describedby="Edit button"
            class="mat-option-button"
            (click)="$event.stopPropagation(); modalForm()?.open(option.ref) ?? openFormFn()?.(option.ref)"
          >
            <mat-icon>edit</mat-icon>
          </button>
        </ng-container>
      </d-select-search>

      <button
        [authBy]="requriedRolesToMofidy()"
        type="button"
        matSuffix
        mat-icon-button
        aria-describedby="Add button"
        class="mat-form-field-suffix-button"
        (click)="$event.stopPropagation(); modalForm()?.open() ?? openFormFn()?.()"
      >
        <mat-icon>add</mat-icon>
      </button>

      <mat-error d-validation-messages [label]="label()"></mat-error>
    </mat-form-field>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DynamicSelectSearch<T> {
  label = input<string>('');
  options = input.required<
    T[] | ((startsWith: string | null, page: number) => Observable<T[]>)
  >();
  modalForm = input<{ open: Function }>();
  openFormFn = input<(...args: any[]) => MatDialogRef<any>>();
  classList = input<string>('', { alias: 'matFormFieldClass' });
  control = input<FormControl>();
  requriedRolesToMofidy = input<string[], string | string[]>([], {
    transform: (v: string | string[]) => [v].flat().filter(Boolean),
  });
  selectionChange = output<T>();
}
