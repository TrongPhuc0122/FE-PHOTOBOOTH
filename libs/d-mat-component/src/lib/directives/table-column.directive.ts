import {
  Directive,
  inject,
  input,
} from '@angular/core';
import { TableColumnDefDirective } from './table-column-def.directive';
import { ContextualValue } from '../models';

/**
 * TableColumnDirective
 * 
 * Represents the cell configuration for a table column.
 * 
 * This directive accepts styling, CSS classes, and colspan
 * settings to be applied to the cell rendered within the column.
 * It is linked with the corresponding `TableColumnDefDirective`.
 */
@Directive({
  selector: '[d-column-cell]',
})
export class TableColumnDirective {
  style = input<ContextualValue>('', { alias: 'cellStyle' });
  class = input<ContextualValue>('', { alias: 'cellClass' });
  colspan = input<ContextualValue>(1);

  private _columnDef = inject(TableColumnDefDirective, {
    optional: true,
    host: true,
  });

  constructor() {
    if (this._columnDef) {
      this._columnDef._registerColumnDirective(this);
    }
  }
}
