import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogTitle,
} from '@angular/material/dialog';
import { MarkdownPipe } from '../../pipes/markdown.pipe';
import { DMatComponentIntl } from '../../models';
import { ALERT_INTL } from '../../tokens/d-mat-component-intl-tokens';

/**
 * Component that displays an alert message and handles user actions.
 *
 * Used internally by an alert helper service to show alert dialogs dynamically.
 *
 * The `option` property is used to configure the alert content and behavior.
 * It can include the alert type, title, message, detailed description, and
 * an optional action callback function.
 *
 * Example usage via `alertHelper`:
 * ```ts
 * const alertHelper = inject(AlertHelper);
 *
 * alertHelper.alert({
 *   type: AlertType.Warn,
 *   title: 'Warning',
 *   message: 'Message text',
 *   detail: 'Note: More details about alert.',
 *   action: () => yourActionFn(),
 * });
 * ```
 */
@Component({
  selector: 'd-alert',
  imports: [
    MatButtonModule,
    MatDialogClose,
    MatDialogActions,
    MatDialogContent,
    MatDialogTitle,
    MarkdownPipe,
  ],
  template: `
    <h2 mat-dialog-title [class]="option.type">
      {{ option.title }}
    </h2>

    <mat-dialog-content [style.overflow]="'visible'">
      @switch (option.type) { @case ('error') {
      <div class="alert-notif">
        <div class="alert-notif-error">
          <div class="alert-notif-error-x">
            <div class="alert-notif-error-left"></div>
            <div class="alert-notif-error-right"></div>
          </div>
          <div class="alert-notif-error-placeholder"></div>
          <div class="alert-notif-error-fix"></div>
        </div>
      </div>
      } @case ('success') {
      <div class="alert-notif">
        <div class="alert-notif-success">
          <div class="alert-notif-success-tip"></div>
          <div class="alert-notif-success-long"></div>
          <div class="alert-notif-success-placeholder"></div>
          <div class="alert-notif-success-fix"></div>
        </div>
      </div>
      } @case ('warn') {
      <div class="alert-notif">
        <div class="alert-notif-warning">
          <div class="alert-notif-warning-body"></div>
          <div class="alert-notif-warning-dot"></div>
        </div>
      </div>
      } }

      <p
        class="text-center mt-4 whitespace-pre-line"
        [innerHTML]="option.message | markdown"
      ></p>
      @if (option.detail) {
      <p
        class="text-center text-gray-500 mt-2 whitespace-pre-line"
        [innerHTML]="option.detail | markdown"
      ></p>
      }
    </mat-dialog-content>

    <mat-dialog-actions>
      @if (!option.hideCloseButton) {
      <button
        mat-button
        mat-dialog-close="Closed"
        aria-describedby="Close button"
      >
        {{ option.closeLabel || alertIntl.closeBtnLabel }}
      </button>
      } @if (!!option.action) {
      <button
        mat-button
        [class]="option.type"
        (click)="doAction()"
        mat-dialog-close="Confirmed"
        aria-describedby="Confirm button"
        cdkFocusInitial
      >
        {{ option.actionLabel || alertIntl.confirmBtnLabel }}
      </button>
      }
    </mat-dialog-actions>
  `,
  styles: [
    `
      .alert-notif {
        background-color: inherit;
        height: 100px;
        display: flex;
        justify-content: center;
        align-items: center;

        .alert-notif-success {
          border-radius: 50%;
          border: 4px solid #a5dc86;
          box-sizing: content-box;
          height: 80px;
          padding: 0;
          position: relative;
          background-color: inherit;
          width: 80px;

          &:after,
          &:before {
            background: inherit;
            content: '';
            height: 120px;
            position: absolute;
            transform: rotate(45deg);
            width: 60px;
          }

          &:before {
            border-radius: 40px 0 0 40px;
            width: 26px;
            height: 80px;
            top: -17px;
            left: 5px;
            transform-origin: 60px 60px;
            transform: rotate(-45deg);
          }

          &:after {
            border-radius: 0 120px 120px 0;
            left: 30px;
            top: -11px;
            transform-origin: 0 60px;
            transform: rotate(-45deg);
            animation: rotatePlaceholder 4.25s ease-in;
          }

          .alert-notif-success-placeholder {
            border-radius: 50%;
            border: 4px solid rgba(165, 220, 134, 0.25);
            box-sizing: content-box;
            height: 80px;
            left: -4px;
            position: absolute;
            top: -4px;
            width: 80px;
            z-index: 2;
          }

          .alert-notif-success-fix {
            background-color: inherit;
            height: 90px;
            left: 28px;
            position: absolute;
            top: 8px;
            transform: rotate(-45deg);
            width: 5px;
            z-index: 1;
          }

          .alert-notif-success-tip,
          .alert-notif-success-long {
            background-color: #a5dc86;
            border-radius: 2px;
            height: 5px;
            position: absolute;
            z-index: 2;
          }

          .alert-notif-success-tip {
            left: 14px;
            top: 46px;
            transform: rotate(45deg);
            width: 25px;
            animation: animateSuccessTip 0.75s;
          }

          .alert-notif-success-long {
            right: 8px;
            top: 38px;
            transform: rotate(-45deg);
            width: 47px;
            animation: animateSuccessLong 0.75s;
          }
        }

        .alert-notif-warning {
          border-radius: 50%;
          border: 4px solid #f8bb86;
          box-sizing: content-box;
          height: 80px;
          padding: 0;
          position: relative;
          background-color: inherit;
          width: 80px;
          animation: scaleWarning 0.75s infinite alternate;

          &:after,
          &:before {
            background: inherit;
            content: '';
            border-radius: 50%;
            height: 100%;
            position: absolute;
            width: 100%;
          }

          &:before {
            display: inline-block;
            opacity: 0;
            animation: pulseWarning 2s linear infinite;
          }

          &:after {
            display: block;
            z-index: 1;
          }

          .alert-notif-warning-body {
            background-color: #f8bb86;
            border-radius: 2px;
            height: 47px;
            left: 50%;
            margin-left: -2px;
            position: absolute;
            top: 10px;
            width: 5px;
            z-index: 2;
            animation: pulseWarningIns 0.75s infinite alternate;
          }

          .alert-notif-warning-dot {
            background-color: #f8bb86;
            border-radius: 50%;
            bottom: 10px;
            height: 7px;
            left: 50%;
            margin-left: -3px;
            position: absolute;
            width: 7px;
            z-index: 2;
            animation: pulseWarningIns 0.75s infinite alternate;
          }
        }

        .alert-notif-error {
          border-radius: 50%;
          border: 4px solid #f27474;
          box-sizing: content-box;
          height: 80px;
          padding: 0;
          position: relative;
          background-color: inherit;
          width: 80px;
          animation: animateErrorIcon 0.5s;

          &:after,
          &:before {
            background: inherit;
            content: '';
            height: 120px;
            position: absolute;
            transform: rotate(45deg);
            width: 60px;
          }

          &:before {
            border-radius: 40px 0 0 40px;
            width: 26px;
            height: 80px;
            top: -17px;
            left: 5px;
            transform-origin: 60px 60px;
            transform: rotate(-45deg);
          }

          &:after {
            border-radius: 0 120px 120px 0;
            left: 30px;
            top: -11px;
            transform-origin: 0 60px;
            transform: rotate(-45deg);
            animation: rotatePlaceholder 4.25s ease-in;
          }

          .alert-notif-error-x {
            display: block;
            position: relative;
            z-index: 2;
          }

          .alert-notif-error-placeholder {
            border-radius: 50%;
            border: 4px solid rgba(200, 0, 0, 0.2);
            box-sizing: content-box;
            height: 80px;
            left: -4px;
            position: absolute;
            top: -4px;
            width: 80px;
            z-index: 2;
          }

          .alert-notif-error-fix {
            background-color: inherit;
            height: 90px;
            left: 28px;
            position: absolute;
            top: 8px;
            transform: rotate(-45deg);
            width: 5px;
            z-index: 1;
          }

          .alert-notif-error-left,
          .alert-notif-error-right {
            border-radius: 2px;
            display: block;
            height: 5px;
            position: absolute;
            z-index: 2;
            background-color: #f27474;
            top: 37px;
            width: 47px;
          }

          .alert-notif-error-left {
            left: 17px;
            transform: rotate(45deg);
            animation: animateXLeft 0.75s;
          }

          .alert-notif-error-right {
            right: 16px;
            transform: rotate(-45deg);
            animation: animateXRight 0.75s;
          }
        }
      }

      @keyframes animateSuccessTip {
        0%,
        54% {
          width: 0;
          left: 1px;
          top: 19px;
        }

        70% {
          width: 50px;
          left: -8px;
          top: 37px;
        }

        84% {
          width: 17px;
          left: 21px;
          top: 48px;
        }

        100% {
          width: 25px;
          left: 14px;
          top: 45px;
        }
      }

      @keyframes animateSuccessLong {
        0%,
        65% {
          width: 0;
          right: 46px;
          top: 54px;
        }

        84% {
          width: 55px;
          right: 0;
          top: 35px;
        }

        100% {
          width: 47px;
          right: 8px;
          top: 38px;
        }
      }

      @keyframes rotatePlaceholder {
        0%,
        5% {
          transform: rotate(-45deg);
        }

        100%,
        12% {
          transform: rotate(-405deg);
        }
      }

      @keyframes scaleWarning {
        0% {
          transform: scale(1);
        }

        30% {
          transform: scale(1.02);
        }

        100% {
          transform: scale(1);
        }
      }

      @keyframes pulseWarning {
        0% {
          background-color: inherit;
          transform: scale(1);
          opacity: 0.5;
        }

        30% {
          background-color: inherit;
          transform: scale(1);
          opacity: 0.5;
        }

        100% {
          background-color: #f8bb86;
          transform: scale(2);
          opacity: 0;
        }
      }

      @keyframes pulseWarningIns {
        0% {
          background-color: #f8d486;
        }

        100% {
          background-color: #f8bb86;
        }
      }

      @keyframes animateErrorIcon {
        0% {
          transform: rotateX(100deg);
          opacity: 0;
        }

        100% {
          transform: rotateX(0deg);
          opacity: 1;
        }
      }

      @keyframes animateXLeft {
        0%,
        65% {
          left: 82px;
          top: 95px;
          width: 0;
        }

        84% {
          left: 14px;
          top: 33px;
          width: 47px;
        }

        100% {
          left: 17px;
          top: 37px;
          width: 47px;
        }
      }

      @keyframes animateXRight {
        0%,
        65% {
          right: 82px;
          top: 95px;
          width: 0;
        }

        84% {
          right: 14px;
          top: 33px;
          width: 47px;
        }

        100% {
          right: 16px;
          top: 37px;
          width: 47px;
        }
      }
    `,

    `
      h2.error {
        @apply text-[var(--mat-sys-error)];
      }

      h2.warn {
        @apply text-[var(--mat-extended-color-warn-color-container)];
      }

      h2.success {
        @apply text-[var(--mat-extended-color-success-color-container)];
      }
    `,
  ],
  providers: [
    {
      provide: ALERT_INTL,
      useFactory: (intl: DMatComponentIntl) => intl.getIntl('alert'),
      deps: [DMatComponentIntl],
    },
  ],
})
export class AlertComponent {
  option = inject(MAT_DIALOG_DATA).option;
  alertIntl = inject(ALERT_INTL);

  doAction(): void {
    if (this.option.action) this.option.action();
  }
}
