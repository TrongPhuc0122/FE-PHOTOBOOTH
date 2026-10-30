import {
  computed,
  Directive,
  inject,
  input,
  InputSignal,
  InputSignalWithTransform,
  signal,
  Signal,
  TemplateRef,
} from '@angular/core';
import { TableHeaderDirective } from './table-header.directive';

/**
 * Defines a header cell template for a table column.
 * The directive accepts a column identifier as an input signal.
 * It registers the associated header directive instance for internal coordination.
 * Provides optional signals for sticky positioning, style, and classes.
 */
@Directive({
  selector: '[dHeaderCellDef]',
})
export class TableHeaderDefDirective {
  columnDef = input.required<string>({ alias: 'dHeaderCellDef' });
  templateRef = inject(TemplateRef<any>);

  private _headerDirectiveInstance = signal<TableHeaderDirective | null>(null);

  _registerHeaderDirective(dir: TableHeaderDirective) {
    this._headerDirectiveInstance.set(dir);
  }

  get headerDirectiveRegistered(): Signal<boolean> {
    return computed(() => !!this._headerDirectiveInstance());
  }

  get sticky():
    | InputSignalWithTransform<boolean, string | boolean>
    | undefined
    | undefined {
    return this._headerDirectiveInstance()?.sticky;
  }

  get style(): InputSignal<string> | undefined {
    return this._headerDirectiveInstance()?.style;
  }

  get class(): InputSignal<string> | undefined {
    return this._headerDirectiveInstance()?.class;
  }
}
