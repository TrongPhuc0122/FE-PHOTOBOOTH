/**
 * Enum representing the types of toast notifications.
 * Used to specify the style and purpose of the toast message.
 */
export enum ToastType {
  /** Represents an error toast notification, typically styled in red or danger theme. */
  Error = 'error',

  /** Represents a success toast notification, typically styled in green or success theme. */
  Success = 'success',

  /** Represents a warning toast notification, typically styled in yellow or warning theme. */
  Warn = 'warn',
}

/**
 * Interface defining the options for displaying a toast notification.
 */
export interface IToastOption {
  /**
   * The type of toast notification to display.
   * Determines the visual style and semantic meaning (error, success, or warning).
   */
  type: ToastType;

  /**
   * The message content shown inside the toast notification.
   * Should provide brief, clear information about the notification.
   */
  message: string;
}
