import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  Signal,
} from '@angular/core';

import { MatIconModule } from '@angular/material/icon';
import { IToastOption, ToastType } from '../../models/toast-option';
import { ToastHelper } from '../../utils/toast-helper';
import { MarkdownPipe } from '../../pipes/markdown.pipe';
import { SwipeDirective } from '../../directives';

class Toast implements IToastOption {
  id: number;
  type: ToastType;
  message: string;
  theme: Signal<string>;
  icon: Signal<string>;

  constructor(option: IToastOption) {
    this.id = (option as any).id;
    this.type = option.type;
    this.message = option.message;
    this.theme = computed(() => {
      switch (this.type) {
        case ToastType.Error:
          return 'border-red-600 bg-red-100 text-red-600';
        case ToastType.Success:
          return 'border-emerald-500 bg-emerald-50 text-emerald-500';
        case ToastType.Warn:
          return 'border-yellow-500 bg-yellow-50 text-yellow-500';
      }
    });
    this.icon = computed(() => {
      switch (this.type) {
        case ToastType.Error:
          return 'cancel';
        case ToastType.Success:
          return 'check_circle';
        case ToastType.Warn:
          return 'error';
      }
    });
  }
}

/**
 * Component that displays toast notifications and manages their lifecycle.
 *
 * Used internally by a toast helper service to show toast messages dynamically.
 *
 * The component subscribes to a reactive toast queue provided by the helper.
 * Each toast includes a type, message which can update reactively.
 *
 * Example usage via `toastHelper`:
 * ```html
 * <!-- app.component.html -->
 * <d-toasts></d-toasts>
 * <router-outlet></router-outlet>
 * ```
 * 
 * ```ts
 * const toastHelper = inject(ToastHelper);
 * 
 * toastHelper.show({
 *   type: ToastType.Success,
 *   message: 'Operation completed successfully',
 * });
 * ```
 */
@Component({
  selector: 'd-toasts',
  imports: [MatIconModule, MarkdownPipe, SwipeDirective],
  template: `
    @let toasts = toastQueue(); @for (toast of toasts; track toast.id) {
    <article
      swipeable
      class="toast"
      [class]="toast.theme()"
      (swipeRight)="toastHelper.removeToast(toast.id)"
      allowSwipeDown="false"
      allowSwipeLeft="false"
      allowSwipeUp="false"
      minDistance="100"
    >
      <mat-icon>{{ toast.icon() }}</mat-icon>
      <p class="toast-content text-overflow-5" [innerHTML]="toast.message | markdown"></p>
      <mat-icon
        class="max-sm:hidden text-[var(--mat-sys-outline)] self-start cursor-pointer z-20 scale-75"
        (click)="toastHelper.removeToast(toast.id)"
        (touchend)="toastHelper.removeToast(toast.id)"
      >
        clear
      </mat-icon>
    </article>
    }
  `,
  styles: [
    `
      :host {
        @apply absolute top-2 right-3 z-[1100] overflow-hidden;
      }

      .toast-content {
        @apply text-sm whitespace-pre-line;
      }

      .toast {
        @apply relative w-[350px] rounded-sm shadow-md p-3 mb-3 border-l-4 grid grid-cols-[24px_1fr_24px] items-center gap-3;
        animation: slideInLeft ease 0.3s, fadeOut linear 1s 5s forwards;
      }

      @keyframes slideInLeft {
        from {
          opacity: 0;
          transform: translateX(calc(100% + 32px));
        }
        to {
          opacity: 1;
          transform: translateX(0);
        }
      }

      @keyframes fadeOut {
        to {
          opacity: 0;
          transform: translateY(-100%);
        }
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ToastsComponent {
  protected readonly toastHelper = inject(ToastHelper);
  protected readonly toastQueue: Signal<Toast[]> = computed(() =>
    this.toastHelper.toastQueue().map((o) => new Toast(o))
  );

  toastType = ToastType;
}
