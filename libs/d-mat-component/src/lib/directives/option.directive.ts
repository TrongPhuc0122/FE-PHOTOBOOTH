import { Directive, inject, TemplateRef } from '@angular/core';

/**
 * OptionDirective is used to customize the content of an option element within
 * the `SelectComponent` or `SelectSearchComponent`.
 *
 * It allows you to define a custom template for how each option is displayed in the dropdown.
 * This directive should be applied to an <ng-template> element.
 *
 * Usage example:
 * ```
 * <d-select [options]="options">
 *   <ng-template dOption let-option>
 *     <span>{{ option.label }} - {{ option.description }}</span>
 *   </ng-template>
 * </d-select>
 * ```
 */
@Directive({
  selector: '[dOption]',
})
export class OptionDirective {
  templateRef = inject(TemplateRef<any>);
}
