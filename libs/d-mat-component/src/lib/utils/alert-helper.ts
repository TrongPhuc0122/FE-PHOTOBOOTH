import { inject, Injectable } from "@angular/core";
import { MatDialog, MatDialogConfig, MatDialogRef } from "@angular/material/dialog";
import { IAlertOption } from "../models";
import { AlertComponent } from "../components/alert/alert.component";

/**
 * Utility service to show alert dialogs using Angular Material's MatDialog.
 * Wraps opening of a reusable AlertComponent with customizable options.
 *
 * Methods:
 * - `alert(option: IAlertOption, config?: MatDialogConfig): MatDialogRef<AlertComponent>`
 *   Opens an alert dialog with specified options and optional Angular Material dialog config.
 *
 * Parameters:
 * - option: `IAlertOption`
 *    Configuration options for the alert content (e.g. title, message, buttons).
 * - config: `MatDialogConfig` (optional)
 *    Additional configuration for the dialog (e.g. width, disableClose).
 *
 * Returns:
 * - `MatDialogRef<AlertComponent>`: Reference to the opened dialog instance.
 *
 * Usage example:
 *
 * ```
 * private readonly _alertHelper = inject(AlertHelper)
 *
 * showAlert() {
 *   const modalRef = this.alertHelper.alert({
 *     type: AlertType.Warn,
 *     title: 'Warning',
 *     message: 'Are you sure you want to delete this item?',
 *     action: () => {
 *         // Handle confirmation
 *      }
 *   }, {
 *     width: '400px',
 *     disableClose: true
 *   });
 * }
 * ```
 */
@Injectable({
  providedIn: 'root'
})
export class AlertHelper {
    private readonly _dialog = inject(MatDialog);

    alert(option: IAlertOption, config?: MatDialogConfig): MatDialogRef<AlertComponent> {
        return this._dialog.open(AlertComponent, {
            ...config,
            data: {
                option: option,
            },
        });
    }
}