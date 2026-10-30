import { Directive, inject, input } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatMenuTrigger } from '@angular/material/menu';
import { delay } from 'rxjs';

@Directive({
  selector: '[selectMenu]',
})
export class SelectMenuDirective {
  matSelect = input.required<any>({ alias: 'selectMenu' });

  private readonly _matMenuTrigger = inject(MatMenuTrigger, { self: true });

  constructor() {
    if (!this._matMenuTrigger) {
      console.error('SelectMenuDirective required a MatMenuTrigger');
      return;
    }

    this._matMenuTrigger.menuOpened
      .pipe(takeUntilDestroyed(), delay(100))
      .subscribe((_) => this.matSelect().open());
  }
}
