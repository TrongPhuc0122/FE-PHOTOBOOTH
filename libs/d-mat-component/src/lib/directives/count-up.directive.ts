import { Directive, ElementRef, inject, input, Renderer2 } from '@angular/core';
import { NumericPipe } from '../pipes/numeric.pipe';
import {
  animationFrameScheduler,
  combineLatest,
  distinctUntilChanged,
  endWith,
  interval,
  map,
  Subject,
  switchMap,
  takeUntil,
  takeWhile,
} from 'rxjs';
import { toObservable } from '@angular/core/rxjs-interop';

/**
 * Directive that animates a numeric value counting up from 0 to a target number within a given duration.
 * 
 * Primarily used for animated numeric displays such as stats, counters, or badges.
 * 
 * Inputs:
 * - `countUp`: The target number to count up to. The directive will incrementally display values from 0 up to this number.
 * - `duration`: (Optional) The total animation time in milliseconds. Default duration is applied if not set.
 * - `format`: (Optional) Boolean indicating whether to format the displayed number (e.g., with thousands separators).
 * 
 * The directive updates the host element's text content to show the animated count.
 * 
 * Usage example:
 * ```html
 * <span [countUp]="1000" [duration]="1500" [format]="true"></span>
 * ```
 */
@Directive({
  selector: '[countUp]',
})
export class CountUpDirective {
  count = input.required<number, number | string>({
    alias: 'countUp',
    transform: (v: string | number) => NumericPipe.parseNumeric(v),
  });

  duration = input<number>(300);
  format = input<boolean>(true);

  private readonly _elementRef = inject(ElementRef);
  private readonly _renderer = inject(Renderer2);
  private readonly _numericPipe = new NumericPipe();

  private readonly currentCount$ = combineLatest([
    toObservable(this.count),
    toObservable(this.duration),
  ]).pipe(
    switchMap(([count, duration]) => {
      // get the time when animation is triggered
      const startTime = animationFrameScheduler.now();

      return interval(0, animationFrameScheduler).pipe(
        // calculate elapsed time
        map(() => animationFrameScheduler.now() - startTime),
        // calculate progress
        map((elapsedTime) => elapsedTime / duration),
        // complete when progress is greater than 1
        takeWhile((progress) => progress <= 1),
        // apply quadratic ease-out
        // for faster start and slower end of counting
        map(easeOutQuad),
        // calculate current count
        map((progress) => Math.round(progress * count)),
        // make sure that last emitted value is count
        endWith(count),
        distinctUntilChanged()
      );
    })
  );

  destroy$ = new Subject<void>();

  ngOnInit(): void {
    this.currentCount$
      .pipe(takeUntil(this.destroy$))
      .subscribe((currentCount) => {
        this._renderer.setProperty(
          this._elementRef.nativeElement,
          'innerHTML',
          this.format() ? this._numericPipe.transform(currentCount) : currentCount
        );
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}

const easeOutQuad = (x: number): number => x * (2 - x);
