import { coerceBooleanProperty } from '@angular/cdk/coercion';

import {
  ChangeDetectionStrategy,
  Component,
  contentChild,
  inject,
  input,
  InputSignal,
  InputSignalWithTransform,
  TemplateRef,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogActions,
  MatDialogClose,
  MatDialogConfig,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle,
} from '@angular/material/dialog';
import { take } from 'rxjs';
import {
  ModalActionsDirective,
  ModalContentDirective,
  ModalTitleDirective,
} from '../../directives';
import { DMatComponentIntl } from '../../models';
import { MODAL_INTL } from '../../tokens/d-mat-component-intl-tokens';
import { NgTemplateOutlet } from '@angular/common';

interface IModalData {
  title: InputSignal<string>;
  titleTemplate: TemplateRef<any> | undefined;
  contentTemplate: TemplateRef<any> | undefined;
  actionsTemplate: TemplateRef<any> | undefined;
  enableCloseButton: InputSignalWithTransform<boolean, string | boolean>;
  hideTitle: InputSignalWithTransform<boolean, string | boolean>;
}

/**
 * A reusable modal dialog component that supports dynamic content and action templates,
 * customizable title, and optional close button.
 *
 * Inputs:
 * - `title`: InputSignal<string>
 *    The modal dialog's title text.
 *
 * - `enableCloseButton`: InputSignalWithTransform<boolean, string | boolean>
 *    Controls whether a close button is displayed in the modal header.
 *
 * - `hideTitle`: InputSignalWithTransform<boolean, string | boolean>
 *    Controls whether the title section is hidden entirely.
 *
 * Content Projection:
 * - Supports projecting content into named slots:
 * - Title slot for main modal (via ModalTitleDirective)
 * - Content slot for main modal body (via ModalContentDirective)
 * - Actions slot for footer buttons or other controls (via ModalActionsDirective)
 *
 * Methods:
 * - `open(config?: MatDialogConfig): MatDialogRef<ModalDialog>`
 *    Opens the modal dialog with optional Angular Material dialog configuration.
 *
 * Usage:
 * ```html
 * <d-modal [title]="modalTitle" [enableCloseButton]="true" [hideTitle]="false">
 *   <ng-template dModalContent>
 *     <!-- Custom content here -->
 *   </ng-template>
 *   <ng-template dModalActions>
 *     <!-- Action buttons here -->
 *   </ng-template>
 * </d-modal>
 * ```
 */
@Component({
  selector: 'd-modal',
  template: ``,
})
export class Modal {
  private readonly _dialog = inject(MatDialog);

  dialogRef: MatDialogRef<ModalDialog> | null = null;

  title = input<string>('');
  enableCloseButton = input<boolean, boolean | string>(true, {
    transform: (v: string | boolean) => coerceBooleanProperty(v),
  });
  hideTitle = input<boolean, boolean | string>(false, {
    transform: (v: string | boolean) => coerceBooleanProperty(v),
  });
  titleDirective = contentChild(ModalTitleDirective);
  contentDirective = contentChild(ModalContentDirective);
  actionsDirective = contentChild(ModalActionsDirective);

  open(config?: MatDialogConfig): MatDialogRef<ModalDialog> {
    const data: IModalData = {
      title: this.title,
      titleTemplate: this.titleDirective()?.templateRef,
      contentTemplate: this.contentDirective()?.templateRef,
      actionsTemplate: this.actionsDirective()?.templateRef,
      enableCloseButton: this.enableCloseButton,
      hideTitle: this.hideTitle,
    };

    this.dialogRef = this._dialog.open(ModalDialog, {
      data: data,
      position: { top: '60px' },
      ...config,
    });

    this.dialogRef
      .afterClosed()
      .pipe(take(1))
      .subscribe((_) => (this.dialogRef = null));

    return this.dialogRef;
  }
}

/**
 * The internal dialog wrapper used by Modal.
 * Receives modal data via the `data` property of type IModalData.
 */
@Component({
  selector: 'd-modal-dialog',
  imports: [
    MatDialogContent,
    MatDialogClose,
    MatDialogTitle,
    MatButtonModule,
    MatDialogActions,
    NgTemplateOutlet,
  ],
  template: `
    @if (!data.hideTitle()) { @if (data.titleTemplate) {
    <ng-container *ngTemplateOutlet="data.titleTemplate || null"></ng-container>
    } @else {
    <h2
      mat-dialog-title
      class="!text-xl !font-medium !text-[var(--mat-sys-primary)]"
    >
      {{ data.title() }}
    </h2>
    } }

    <mat-dialog-content [class]="data.hideTitle() ? '!pb-[2px]' : ''">
      <ng-container
        *ngTemplateOutlet="data.contentTemplate || null"
      ></ng-container>
    </mat-dialog-content>

    @if (data.actionsTemplate || data.enableCloseButton()) {
    <mat-dialog-actions>
      <ng-container
        *ngTemplateOutlet="data.actionsTemplate || null"
      ></ng-container>

      @if (data.enableCloseButton()) {
      <button mat-button mat-dialog-close aria-describedby="Close button">
        {{ modalIntl.closeBtnLabel }}
      </button>
      }
    </mat-dialog-actions>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: MODAL_INTL,
      useFactory: (intl: DMatComponentIntl) => intl.getIntl('modal'),
      deps: [DMatComponentIntl],
    },
  ],
})
export class ModalDialog {
  data: IModalData = inject(MAT_DIALOG_DATA);
  protected modalIntl = inject(MODAL_INTL);
}
