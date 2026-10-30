import { Directive, ElementRef, inject } from '@angular/core';

@Directive({
  selector: '[dSelectClear]',
})
export class SelectClearDirective {
  elementRef = inject(ElementRef);
}
