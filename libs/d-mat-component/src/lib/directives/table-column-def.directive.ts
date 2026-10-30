import {
  computed,
  Directive,
  effect,
  forwardRef,
  inject,
  input,
  InputSignal,
  InputSignalWithTransform,
  Signal,
  signal,
  TemplateRef,
} from '@angular/core';
import { TableColumnDirective } from './table-column.directive';
import { ContextualValue, ICellContext } from '../models';

/**
 * Defines a column in the table. 
 * 
 * This directive captures a template that represents the cell content
 * for a specific column identified by the `columnDef` input.
 * It registers the corresponding TableColumnDirective instance
 * and provides styling, class, and colspan information for the column.
 */
@Directive({
  selector: '[dColumnCellDef]',
})
export class TableColumnDefDirective<T = any> {
  columnDef = input.required<string>({ alias: 'dColumnCellDef' });
  templateRef = inject(TemplateRef<any>);

  private _columnDirectiveInstance = signal<TableColumnDirective | null>(null);

  _registerColumnDirective(dir: TableColumnDirective) {
    this._columnDirectiveInstance.set(dir);
  }

  get columnDirectiveRegistered(): Signal<boolean> {
    return computed(() => !!this._columnDirectiveInstance());
  }

  get style(): InputSignal<ContextualValue> | undefined {
    return this._columnDirectiveInstance()?.style;
  }

  get class(): InputSignal<ContextualValue> | undefined{
    return this._columnDirectiveInstance()?.class;
  }

  get colspan(): InputSignal<ContextualValue> | undefined {
    return this._columnDirectiveInstance()?.colspan!;
  }
}
