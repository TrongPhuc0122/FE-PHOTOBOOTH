import { Directive, inject, TemplateRef } from '@angular/core';

/**
 * Marks a template to be used as a right-aligned button group
 * displayed above the table.
 * 
 * This directive captures the template reference that defines
 * the button group content. The table component can render
 * this template in the appropriate location.
 */
@Directive({
  selector: '[dTableButtonGroup]',
})
export class TableButtonGroupDirective {
  templateRef = inject(TemplateRef<any>);
}
