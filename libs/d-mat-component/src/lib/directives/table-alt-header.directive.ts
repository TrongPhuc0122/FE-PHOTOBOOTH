import {
  coerceBooleanProperty,
  coerceNumberProperty,
} from '@angular/cdk/coercion';
import { Directive, inject, input } from '@angular/core';
import { ContextualValue } from '../models';
import { TableAltHeaderDefDirective } from './table-alt-header-def.directive';

/**
 * Directive applied to an alternate header cell element.
 * It controls the presentation of the cell, including:
 * - sticky positioning (fixed during scrolling)
 * - colspan and rowspan to control cell span
 * - custom style and CSS class binding
 * 
 * This directive complements `TableAltHeaderDefDirective` by applying
 * visual and layout properties to the alternate header cell.
 */
@Directive({
  selector: '[d-alt-header-cell]',
})
export class TableAltHeaderDirective {
  sticky = input<boolean, boolean | string>(false, {
    transform: (v: string | boolean) => coerceBooleanProperty(v),
  });
  colspan = input<number, number | string>(1, {
    transform: (v: string | number) => coerceNumberProperty(v),
  });
  rowspan = input<number, number | string>(1, {
    transform: (v: string | number) => coerceNumberProperty(v),
  });
  style = input<ContextualValue>('', { alias: 'cellStyle' });
  class = input<ContextualValue>('', { alias: 'cellClass' });

  private _altHeaderDef = inject(TableAltHeaderDefDirective, {
    optional: true,
    host: true,
  });

  constructor() {
    if (this._altHeaderDef) {
      this._altHeaderDef._registerAltHeaderDirective(this);
    }
  }
}