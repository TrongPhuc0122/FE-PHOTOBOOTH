import { Directive, inject, TemplateRef } from '@angular/core';

/**
 * Directive to mark and capture the template used for modal action buttons or footer.
 * 
 * Usage:
 * ```html
 * <ng-template dModalActions>
 *   <!-- custom buttons like Save, Cancel here -->
 * </ng-template>
 * ```
 * 
 * This directive exposes the embedded template so the `Modal`
 * can render it in the action/footer section.
 */
@Directive({
  selector: '[dModalActions]',
})
export class ModalActionsDirective {
  templateRef = inject(TemplateRef<any>);
}
