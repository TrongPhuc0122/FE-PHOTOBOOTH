import { computed, Directive, inject, input, InputSignal, InputSignalWithTransform, Signal, signal, TemplateRef } from '@angular/core';
import { TableAltHeaderDirective } from './table-alt-header.directive';
import { ContextualValue } from '../models';

/**
 * Defines a template for an alternate header cell in a table.
 * This directive is used to provide custom content for multi-row headers.
 * It must be associated with a specific column via the `columnDef` input.
 * The template defines what will be rendered in the alternate header cell.
 */
@Directive({
  selector: '[dAltHeaderCellDef]',
})
export class TableAltHeaderDefDirective {
  columnDef = input.required<string>({ alias: 'dAltHeaderCellDef' });
  templateRef = inject(TemplateRef<any>);

  private _altHeaderDirectiveInstance = signal<TableAltHeaderDirective | null>(null);

  _registerAltHeaderDirective(dir: TableAltHeaderDirective) {
    this._altHeaderDirectiveInstance.set(dir);
  }

  get altHeaderDirectiveRegistered(): Signal<boolean> {
    return computed(() => !!this._altHeaderDirectiveInstance());
  }

  get sticky(): InputSignalWithTransform<boolean, string | boolean> | undefined | undefined {
    return this._altHeaderDirectiveInstance()?.sticky;
  }

  get style(): InputSignal<ContextualValue> | undefined {
    return this._altHeaderDirectiveInstance()?.style;
  }

  get class(): InputSignal<ContextualValue> | undefined{
    return this._altHeaderDirectiveInstance()?.class;
  }

  get colspan(): InputSignalWithTransform<number, string | number> | undefined {
    return this._altHeaderDirectiveInstance()?.colspan;
  }

  get rowspan(): InputSignalWithTransform<number, string | number> | undefined {
    return this._altHeaderDirectiveInstance()?.rowspan;
  }
}
