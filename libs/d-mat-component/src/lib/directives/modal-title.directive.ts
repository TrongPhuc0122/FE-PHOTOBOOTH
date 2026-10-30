import { Directive, inject, TemplateRef } from '@angular/core';

/**
 * Directive to mark and capture the title template of a modal.
 * 
 * Usage:
 * ```html
 * <ng-template dModalTitle>
 *   <!-- modal title here -->
 * </ng-template>
 * ```
 * 
 * This directive exposes the embedded template so the `Modal`
 * can render it inside the modal title.
 */
@Directive({
  selector: '[dModalTitle]',
})
export class ModalTitleDirective {
  templateRef = inject(TemplateRef<any>);
}
