/**
 * `AlertType` defines the visual and semantic category of an alert message.
 * It is used to style and distinguish between different types of user feedback.
 *
 * - `Error`: Represents a critical problem or failed action. Typically styled in red.
 * - `Success`: Represents a successful operation. Typically styled in green.
 * - `Warn`: Represents a warning or caution. Typically styled in orange.
 */
export enum AlertType {
  Error = 'error',
  Success = 'success',
  Warn = 'warn'
}

/**
 * `IAlertOption` describes the configuration object used to trigger an alert via `alertHelper`.
 * It controls the content, type, and behavior of the alert displayed in `AlertComponent`.
 *
 * Properties:
 * - `type`: The category of the alert (error, success, or warning) based on `AlertType`.
 * - `title`: The main heading or label of the alert.
 * - `message`: The primary descriptive text explaining the alert.
 * - `detail` (optional): Additional contextual information or a more detailed explanation.
 * - `action` (optional): A callback function executed when the user confirms or accepts the alert's action.
 * - `actionLabel` (optional): The label displayed on the action button (e.g., "Retry", "Confirm").
 * - `closeLabel` (optional): The label for the close button (e.g., "Dismiss", "Cancel").
 * - `hideCloseButton` (optional): If `true`, the close button will not be rendered.
 *
 * Example usage:
 * ```ts
 * this.alertHelper.alert({
 *   type: AlertType.Error,
 *   title: 'Login Failed',
 *   message: 'Invalid username or password.',
 *   action: () => this.retryLogin(),
 *   actionLabel: 'Retry',
 *   closeLabel: 'Cancel'
 * });
 * ```
 */
export interface IAlertOption {
  type: AlertType,
  title: string,
  message: string,
  detail?: string,
  action?: Function,
  actionLabel?: string,
  closeLabel?: string,
  hideCloseButton?: boolean
}