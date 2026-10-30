import { Directive, inject, TemplateRef } from '@angular/core';

/**
 * Directive to mark and capture the main content template of a modal.
 * 
 * Usage:
 * ```html
 * <ng-template dModalContent>
 *   <!-- modal body content here -->
 * </ng-template>
 * ```
 * 
 * This directive exposes the embedded template so the `Modal`
 * can render it inside the modal body.
 */
@Directive({
  selector: '[dModalContent]',
})
export class ModalContentDirective {
  templateRef = inject(TemplateRef<any>);
}
