import {
  Directive,
  ElementRef,
  HostListener,
  inject,
  input,
  Renderer2,
} from '@angular/core';
import { Clipboard } from '@angular/cdk/clipboard';
import { DNotification, DNotificationType } from '@next.client/d-mat-kit';

/**
 * Directive that enables copying specified text content to the clipboard when the host element is clicked.
 *
 * It listens for click events on the element to which it is applied and copies the
 * provided `content` value into the user's clipboard.
 *
 * After a successful copy operation, it can show a toast notification via a toast helper service.
 *
 * Inputs:
 * - `content` (`d-copiable`): The string content to be copied to the clipboard.
 *   If not provided, it can optionally copy the text content of the host element.
 *
 * Usage example:
 * ```html
 * <p [d-copiable]="'Text to copy'">Copy</p>
 * ```
 */
@Directive({
  selector: '[d-copiable]',
})
export class CopiableDirective {
  content = input<string>('', { alias: 'd-copiable' });

  private readonly _clipboard = inject(Clipboard);
  private readonly _notification = inject(DNotification);
  private readonly _elementRef = inject(ElementRef);
  private readonly _renderer = inject(Renderer2);

  ngOnInit(): void {
    this._renderer.addClass(this._elementRef.nativeElement, 'cursor-pointer');
  }

  @HostListener('click', ['$event'])
  copy(event: Event): void {
    const content = this.content() || (event.target as HTMLElement).innerText;
    if (content && this._clipboard.copy(content)) {
      this._notification.toast({
        type: DNotificationType.Success,
        message: $localize`:@@copiable.message:*${content}* đã được sao chép vào bộ nhớ tạm!`,
      });
    }
  }
}
