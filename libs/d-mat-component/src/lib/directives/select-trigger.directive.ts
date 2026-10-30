import { Directive, inject, TemplateRef } from '@angular/core';

/**
 * Directive used to provide a custom display template for the selected option
 * in the d-select component.
 * 
 * Apply this directive to an <ng-template> element inside <d-select> to customize
 * how the currently selected option is rendered in the trigger area (the part
 * of the select that is always visible, even when the dropdown is closed).
 * 
 * Example usage:
 * ```
 * <d-select [options]="options" [(value)]="selected">
 *   <ng-template dSelectTrigger let-option>
 *     <span class="custom-trigger">{{ option.label }} (ID: {{ option.value }})</span>
 *   </ng-template>
 * </d-select>
 * ```
 */
@Directive({
  selector: '[dSelectTrigger]',
})
export class SelectTriggerDirective {
  templateRef = inject(TemplateRef<any>);
}
