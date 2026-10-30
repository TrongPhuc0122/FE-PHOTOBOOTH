import { Directive, EventEmitter, inject } from '@angular/core';
import { MatMenu } from '@angular/material/menu';
import { filter, Observable, Subject, Subscription } from 'rxjs';

/**
 * Directive to customize Angular Material MatMenu behavior.
 * 
 * Prevents the menu from closing when clicking inside the menu panel.
 * This is useful when you want to allow interaction inside the menu
 * (e.g., form inputs, checkboxes) without closing it automatically.
 * 
 * Usage:
 * ```html
 * <button [matMenuTriggerFor]="menu">Open Menu</button>
 * <mat-menu #menu="matMenu" d-popover>
 *   <!-- menu items or interactive content here -->
 * </mat-menu>
 * ```
 */
@Directive({
  selector: 'mat-menu[d-popover]',
})
export class PopoverDirective {
  private readonly _matMenu = inject(MatMenu);

  ngAfterViewInit(): void {
    (this._matMenu as any).closed = this.configureOverlayClose(
      this._matMenu.closed
    );
  }

  private configureOverlayClose(old: MatMenu['closed']): MatMenu['closed'] {
    const upd = new EventEmitter();
    this.feed(
      upd.pipe(
        filter((event) => {
          if (event === 'click') {
            return false;
          }
          return true;
        })
      ),
      old as any
    );
    return upd;
  }

  private feed<T>(from: Observable<T>, to: Subject<T>): Subscription {
    return from.subscribe({
      next: (data) => to.next(data),
      error: (err) => to.error(err),
      complete: () => to.complete,
    });
  }
}
