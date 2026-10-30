import { Directive, inject, TemplateRef } from '@angular/core';

/**
 * Marks a template that defines a gap between searcher and table.
 * It can be used to display filters applied to table.
 */
@Directive({
  selector: '[dTableGap]',
})
export class TableGapDirective {
  templateRef = inject(TemplateRef<any>);
}
