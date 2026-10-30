import { Directive, inject, TemplateRef } from '@angular/core';

/**
 * Marks a template that defines the expandable content of a table row.
 * This template is displayed when the row is expanded.
 */
@Directive({
  selector: '[dTableExpandableRow]',
})
export class TableExpandableRowDirective {
  templateRef = inject(TemplateRef<any>);
}
