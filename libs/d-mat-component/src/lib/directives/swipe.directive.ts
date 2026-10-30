import {
  coerceBooleanProperty,
  coerceNumberProperty,
} from '@angular/cdk/coercion';
import {
  Directive,
  ElementRef,
  HostListener,
  inject,
  input,
  output,
  Renderer2,
} from '@angular/core';

/**
 * Directive to detect swipe gestures on touch devices.
 * Supports swipe left, right, up, down events with configurable allowed directions,
 * minimum swipe distance, and optional CSS transform effect during swipe.
 * 
 * Usage:
 * <div swipeable 
 *      [allowSwipeLeft]="true" 
 *      [allowSwipeRight]="false" 
 *      (swipeLeft)="onSwipeLeft()" 
 *      (swipeRight)="onSwipeRight()">
 * </div>
 */
@Directive({
  selector: '[swipeable]',
})
export class SwipeDirective {
  private readonly _elementRef = inject(ElementRef);
  private readonly _renderer = inject(Renderer2);

  enableTransform = input<boolean, boolean | string>(true, {
    transform: (v: boolean | string) => coerceBooleanProperty(v),
  });
  allowSwipeLeft = input<boolean, boolean | string>(true, {
    transform: (v: boolean | string) => coerceBooleanProperty(v),
  });
  allowSwipeRight = input<boolean, boolean | string>(true, {
    transform: (v: boolean | string) => coerceBooleanProperty(v),
  });
  allowSwipeUp = input<boolean, boolean | string>(true, {
    transform: (v: boolean | string) => coerceBooleanProperty(v),
  });
  allowSwipeDown = input<boolean, boolean | string>(true, {
    transform: (v: boolean | string) => coerceBooleanProperty(v),
  });
  minDistance = input<number, number | string>(50, {
    transform: (v: number | string) => coerceNumberProperty(v),
  });

  private _touchStartX = 0;
  private _touchStartY = 0;
  private _touchEndX = 0;
  private _touchEndY = 0;
  private _dragging = false;

  swipeLeft = output<void>();
  swipeRight = output<void>();
  swipeUp = output<void>();
  swipeDown = output<void>();

  @HostListener('touchstart', ['$event'])
  onTouchStart(event: TouchEvent) {
    event.preventDefault();
    this._dragging = true;
    this._touchStartX = event.changedTouches[0].screenX;
    this._touchStartY = event.changedTouches[0].screenY;

    // Reset transform on new touch
    if (this.enableTransform()) {
      this._renderer.setStyle(
        this._elementRef.nativeElement,
        'transition',
        'none'
      );
    }
  }

  @HostListener('touchmove', ['$event'])
  onTouchMove(event: TouchEvent) {
    if (!this._dragging || !this.enableTransform()) return;
    event.preventDefault();

    const touch = event.touches[0];
    const deltaX = touch.clientX - this._touchStartX;
    const deltaY = touch.clientY - this._touchStartY;

    // Added transformation to the element based on condition
    let translateX = 0;
    let translateY = 0;
    if (
      (this.allowSwipeLeft() && deltaX < 0) ||
      (this.allowSwipeRight() && deltaX > 0)
    ) {
      translateX = deltaX;
    }
    if (
      (this.allowSwipeUp() && deltaY < 0) ||
      (this.allowSwipeDown() && deltaY > 0)
    ) {
      translateY = deltaY;
    }

    this._renderer.setStyle(
      this._elementRef.nativeElement,
      'transform',
      `translate(${translateX}px, ${translateY}px)`
    );
  }

  @HostListener('touchend', ['$event'])
  onTouchEnd(event: TouchEvent) {
    event.preventDefault();
    this._dragging = false;
    this._touchEndX = event.changedTouches[0].screenX;
    this._touchEndY = event.changedTouches[0].screenY;

    this.handleSwipe();
  }

  private handleSwipe() {
    const deltaX = this._touchEndX - this._touchStartX;
    const deltaY = this._touchEndY - this._touchStartY;

    const absDeltaX = Math.abs(deltaX);
    const absDeltaY = Math.abs(deltaY);

    const isHorizontalSwipe =
      absDeltaX > absDeltaY && absDeltaX > this.minDistance();
    const isVerticalSwipe =
      absDeltaY > absDeltaX && absDeltaY > this.minDistance();

    // Reset transform if not a valid swipe
    if (!isHorizontalSwipe && !isVerticalSwipe && this.enableTransform()) {
      this._renderer.setStyle(
        this._elementRef.nativeElement,
        'transition',
        'transform 150ms ease'
      );
      this._renderer.setStyle(
        this._elementRef.nativeElement,
        'transform',
        'translate(0, 0)'
      );
      return;
    }

    // Emit swipe event if direction & threshold matched
    if (isHorizontalSwipe) {
      deltaX > 0 ? this.swipeRight.emit() : this.swipeLeft.emit();
    } else if (isVerticalSwipe) {
      deltaY > 0 ? this.swipeDown.emit() : this.swipeUp.emit();
    }
  }
}
