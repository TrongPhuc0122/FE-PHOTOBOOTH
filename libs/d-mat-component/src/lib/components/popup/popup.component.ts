import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import {
  CdkOverlayOrigin,
  ConnectedPosition,
  OverlayModule,
} from '@angular/cdk/overlay';
import {
  debounceTime,
  filter,
  fromEvent,
  Observable,
  share,
  startWith,
  Subject,
  switchMap,
  takeUntil,
} from 'rxjs';

import { coerceNumberProperty } from '@angular/cdk/coercion';
import { DOCUMENT } from '@angular/common';

/**
 * Overlay popup that positions itself relative to
 * a provided origin element using Angular CDK's overlay system.
 *
 * Inputs:
 * - `cdkOverlayOrigin`: The element reference that the popup will be anchored to.
 * - `position`: Optional array of preferred overlay positions relative to the origin.
 * - `delay`: Optional delay (in ms) before opening or closing the popup.
 *
 * Outputs:
 * - `open`: Emits when the popup is opened.
 * - `close`: Emits when the popup is closed.
 *
 * Usage example:
 * ```ts
 * import { CdkOverlayOrigin } from '@angular/cdk/overlay';
 * ```
 * ```html
 * <img
 *   #CdkOverlayOrigin="cdkOverlayOrigin"
 *   cdkOverlayOrigin
 *   src="product.jpg"
 *   alt="Product image"
 * />
 * <d-popup [cdkOverlayOrigin]="CdkOverlayOrigin">
 *   <img src="product.jpg" alt="Enlarged product image" />
 * </d-popup>
 * ```
 */
@Component({
  selector: 'd-popup',
  imports: [OverlayModule],
  template: `
    <ng-template
      cdkConnectedOverlay
      [cdkConnectedOverlayOrigin]="cdkOverlayOrigin()"
      [cdkConnectedOverlayOpen]="isOpened()"
      (detach)="connectedOverlayDetach()"
      [cdkConnectedOverlayPositions]="position() || []"
    >
      <div #dialog role="dialog" aria-label="Dialog">
        <ng-content></ng-content>
      </div>
    </ng-template>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PopupComponent {
  cdkOverlayOrigin = input.required<CdkOverlayOrigin>();
  position = input<ConnectedPosition[]>();
  delay = input<number, number | string>(200, {
    transform: (v: string | number) => coerceNumberProperty(v),
  });
  closed = output<boolean>();
  opened = output<boolean>();

  private _dialog = viewChild.required<ElementRef>('dialog');

  private _document = inject(DOCUMENT);

  protected isOpened = signal<boolean>(false);
  private _destroy$ = new Subject<void>();

  ngOnInit(): void {
    const CdkOverlayOriginEl = this.cdkOverlayOrigin().elementRef.nativeElement;

    const open$: Observable<MouseEvent> = fromEvent<MouseEvent>(
      CdkOverlayOriginEl,
      'mouseenter'
    ).pipe(
      filter(() => !this.isOpened()),
      switchMap((enterEvent: MouseEvent) =>
        fromEvent<MouseEvent>(this._document, 'mousemove').pipe(
          startWith(enterEvent),
          debounceTime(this.delay()),
          filter((event: MouseEvent) => {
            return CdkOverlayOriginEl.contains(event.target as Node);
          })
        )
      ),
      share()
    );

    open$
      .pipe(takeUntil(this._destroy$))
      .subscribe(() => this.changeState(true));

    const close$: Observable<MouseEvent> = fromEvent<MouseEvent>(
      this._document,
      'mousemove'
    ).pipe(
      debounceTime(this.delay()),
      filter(() => this.isOpened()),
      filter((event: MouseEvent) =>
        this.isMovedOutside(CdkOverlayOriginEl, this._dialog()!, event)
      )
    );

    open$
      .pipe(switchMap(() => close$.pipe(takeUntil(this._destroy$))))
      .subscribe(() => {
        this.changeState(false);
      });

    open$
      .pipe(takeUntil(this._destroy$))
      .subscribe(() => this.changeState(true));
  }

  connectedOverlayDetach() {
    this.changeState(false);
  }

  private changeState(isOpened: boolean) {
    this.isOpened.set(isOpened);
    isOpened ? this.opened.emit(true) : this.closed.emit(true);
  }

  private isMovedOutside(
    CdkOverlayOriginEl: any,
    dialog: ElementRef,
    event: Event
  ): boolean {
    return !(
      CdkOverlayOriginEl.contains(event['target']) ||
      dialog.nativeElement.contains(event['target'])
    );
  }

  ngOnDestroy(): void {
    this._destroy$.next();
    this._destroy$.complete();
  }
}
