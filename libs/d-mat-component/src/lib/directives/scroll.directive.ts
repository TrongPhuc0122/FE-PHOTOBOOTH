import { Directive, ElementRef, inject, input, Optional, output } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatAutocomplete } from '@angular/material/autocomplete';
import { Subject, tap } from 'rxjs';

interface IScrollEvent {
  element: ElementRef | MatAutocomplete;
  scrollEvent: Event;
}

/**
 * Directive to emit a custom scroll event when the user scrolls close to the bottom of
 * a scrollable element or Angular Material Autocomplete panel.
 * 
 * Useful for triggering data fetch/load more functionality on infinite scroll UI patterns.
 * 
 * Usage example:
 * ```html
 * <div onScroll [thresholdPercent]="0.20" (onScroll)="loadMore($event)">
 *   <!-- scrollable content -->
 * </div>
 * 
 * <mat-autocomplete #auto="matAutocomplete" onScroll [thresholdPercent]="0.15" (onScroll)="fetchMoreOptions($event)">
 *   <!-- autocomplete options -->
 * </mat-autocomplete>
 * ```
 */
@Directive({
  selector: '[onScroll]'
})
export class ScrollDirective {
  private _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

  thresholdPercent = input(.95);
  scroll = output<IScrollEvent>({ alias: 'onScroll' });

  private _onDestroy = new Subject();

  constructor(
    @Optional() private readonly _matAutocomplete: MatAutocomplete
  ) {
    if (!!this._matAutocomplete) {
      this._matAutocomplete.opened
        .pipe(
          tap(() => {
            setTimeout(() => {
              if (this._matAutocomplete.panel) {
                this.removeScrollEventListener(this._matAutocomplete.panel.nativeElement);
                this._matAutocomplete.panel.nativeElement.addEventListener('scroll', this.onScroll.bind(this))
              }
            });
          }),
          takeUntilDestroyed()
        )
        .subscribe();

      this._matAutocomplete.closed.
        pipe(
          tap(() => {
            if (this._matAutocomplete.panel) {
              this.removeScrollEventListener(this._matAutocomplete.panel.nativeElement);
            }
          }),
          takeUntilDestroyed()
        )
        .subscribe();
    } else {
      this.removeScrollEventListener(this._elementRef.nativeElement);
      this._elementRef.nativeElement.addEventListener('scroll', this.onScroll.bind(this));
    }
  }

  onScroll(event: Event) {
    if (this.thresholdPercent() === undefined) {
      this.scroll.emit({ element: this._elementRef, scrollEvent: event });
    } else {
      const threshold = this.thresholdPercent() * 100 * (<HTMLInputElement>event.target).scrollHeight / 100;
      const current = (<HTMLInputElement>event.target).scrollTop + (<HTMLInputElement>event.target).clientHeight;

      if (current > threshold) {
        this.scroll.emit({ element: this._elementRef, scrollEvent: event });
      }
    }
  }

  private removeScrollEventListener(nativeElement: any) {
    nativeElement.removeEventListener('scroll', this.onScroll.bind(this));
  }

  ngOnDestroy() {
    this._onDestroy.next(null);
    this._onDestroy.complete();

    this.removeScrollEventListener(this._matAutocomplete?.panel ? this._matAutocomplete.panel.nativeElement : this._elementRef.nativeElement);
  }
}