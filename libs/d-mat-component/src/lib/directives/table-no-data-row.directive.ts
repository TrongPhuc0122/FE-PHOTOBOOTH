import { Directive, inject, TemplateRef } from '@angular/core';

/**
 * Marks a template that is shown when the table has no data rows.
 * This typically displays a "no data" message or similar content.
 */
@Directive({
  selector: '[dTableNoDataRow]',
})
export class TableNoDataRowDirective {
  templateRef = inject(TemplateRef<any>);
}
