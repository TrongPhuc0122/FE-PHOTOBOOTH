import { coerceBooleanProperty } from '@angular/cdk/coercion';
import { Directive, inject, input } from '@angular/core';
import { TableHeaderDefDirective } from './table-header-def.directive';

/**
 * Represents an individual header cell within a table.
 * Supports inputs for sticky positioning, inline styles, and CSS classes,
 * all of which can be provided as reactive signals.
 * This directive is linked to its corresponding `TableHeaderDefDirective`.
 */
@Directive({
  selector: '[d-header-cell]',
})
export class TableHeaderDirective {
  sticky = input<boolean, boolean | string>(false, {
    transform: (v: string | boolean) => coerceBooleanProperty(v),
  });
  style = input<string>('', { alias: 'cellStyle' });
  class = input<string>('', { alias: 'cellClass' });

  private _headerDef = inject(TableHeaderDefDirective, {
    optional: true,
    host: true,
  });

  constructor() {
    if (this._headerDef) {
      this._headerDef._registerHeaderDirective(this);
    }
  }
}
