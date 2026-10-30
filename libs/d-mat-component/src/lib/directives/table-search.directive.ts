import { Directive, inject, TemplateRef } from '@angular/core';

/**
 * Marks a template that provides a search input or filter UI for the table.
 * This template is used to capture user input to filter or search table data. Only works when d-table `enablePaging` is true
 */
@Directive({
  selector: '[dTableSearcher]',
})
export class TableSearchDirective {
  templateRef = inject(TemplateRef<any>);
}
