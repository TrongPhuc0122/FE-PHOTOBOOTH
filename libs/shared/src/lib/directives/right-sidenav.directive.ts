import { Directive, inject, TemplateRef } from '@angular/core';

@Directive({
  selector: '[rightSidenav]',
})
export class RightSidenavDirective {
  templateRef = inject(TemplateRef<any>, { optional: true });
}
