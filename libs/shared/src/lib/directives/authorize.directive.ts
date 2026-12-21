import { coerceBooleanProperty } from '@angular/cdk/coercion';
import {
  Directive,
  effect,
  ElementRef,
  inject,
  input,
  Renderer2,
  signal,
  TemplateRef,
  ViewContainerRef,
} from '@angular/core';
import { AUTH_SERVICE } from '../tokens';

@Directive({
  selector: '[authBy]',
  exportAs: 'authEl',
})
export class AuthorizeDirective {
  requiredPermissions = input<string[], string | string[] | undefined>([], {
    alias: 'authBy',
    transform: (v: string | string[] | undefined) =>
      [v].flat().filter(Boolean) as string[],
  });
  requiredEvery = input<boolean, boolean | string | undefined>(true, {
    transform: (v: boolean | string | undefined) =>
      v === undefined ? true : coerceBooleanProperty(v),
  });

  private readonly _authService = inject(AUTH_SERVICE);
  private readonly _renderer = inject(Renderer2);
  private readonly _elementRef = inject(ElementRef);
  private readonly _templateRef = inject(TemplateRef, { optional: true });
  private readonly _viewContainer = inject(ViewContainerRef);

  private _hasView = false;

  private readonly _parentNode = signal(
    this._elementRef?.nativeElement.parentNode
  );
  private readonly _nextSibling = signal(
    this._elementRef?.nativeElement.nextSibling
  );

  constructor() {
    effect(() => {
      // Check to clear/remove and create/append, in case user log in 2 difference accounts
      const loggedIn = !!this._authService.user();
      if (this._templateRef) {
        // user() đổi object sau mỗi lần refresh token: chỉ tạo view khi chưa có, nếu không nút sẽ bị nhân đôi.
        const show = loggedIn && this.isValid();
        if (show && !this._hasView) {
          this._viewContainer.createEmbeddedView(this._templateRef);
          this._hasView = true;
        } else if (!show && this._hasView) {
          this._viewContainer.clear();
          this._hasView = false;
        }
        return;
      }
      if (loggedIn) {
        if (this._parentNode()) {
          this.isValid()
            ? this._nextSibling()
              ? this._renderer.insertBefore(
                  this._parentNode(),
                  this._elementRef.nativeElement,
                  this._nextSibling()
                )
              : this._renderer.appendChild(
                  this._parentNode(),
                  this._elementRef.nativeElement
                )
            : this._renderer.removeChild(
                this._parentNode(),
                this._elementRef.nativeElement
              );
        }
      }
    });
  }

  ngAfterViewInit(): void {
    this._parentNode.set(this._elementRef?.nativeElement.parentNode);
    this._nextSibling.set(this._elementRef?.nativeElement.nextSibling);
  }

  isValid(requiredPermissions: string[] = this.requiredPermissions()): boolean {
    const permissions = this._authService.permissions();

    return !requiredPermissions.length || this.requiredEvery()
      ? requiredPermissions.every((p) => permissions.includes(p))
      : requiredPermissions.some((p) => permissions.includes(p));
  }
}
