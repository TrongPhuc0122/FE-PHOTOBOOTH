import { coerceBooleanProperty } from '@angular/cdk/coercion';
import { Component, HostBinding, input } from '@angular/core';
import { MatProgressSpinner } from '@angular/material/progress-spinner';

@Component({
  selector: 'spinner',
  imports: [MatProgressSpinner],
  template: ` <mat-spinner [diameter]="40"></mat-spinner> `,
  styles: [
    `
      :host {
        @apply absolute inset-0 grid place-content-center bg-black/15;
      }
    `,
  ],
})
export class SpinnerComponent {
  hidden = input<boolean, boolean | string>(false, {
    transform: (value: boolean | string) => coerceBooleanProperty(value),
  });

  @HostBinding('style.z-index') get hostZIndex() {
    return this.hidden() ? '-1' : '1050';
  }
}
