/**
 * Represents an option item used in SelectComponent and SelectSearchComponent.
 * 
 * @template T - Optional type for the reference data associated with the option.
 */
export interface IOption<T = any> {
  /**
   * The underlying value of the option. This is the actual data or identifier
   * that will be bound to the model when this option is selected.
   */
  value: any;

  /**
   * The display text shown to the user for this option.
   */
  text: string;

  /**
   * An optional reference object holding additional data related to this option.
   * This can be used to store extra metadata or complex objects tied to the option.
   */
  ref?: T;
}