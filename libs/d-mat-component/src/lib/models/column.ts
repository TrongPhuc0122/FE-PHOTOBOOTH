/**
 * Defines the configuration for a single table column.
 * Used by TableComponent to render columns with headers, cells, sorting, and sticky behavior.
 */
export interface IColumn {
  /**
   * Unique identifier for the column, usually matches the property name in the data row.
   */
  columnDef: string;

  /**
   * Optional header text displayed in the table's header row.
   * If omitted, columnDef can be used as a fallback.
   */
  header?: string;

  /**
   * Optional function to render cell content.
   * Takes a data row item and returns a string to display in the cell.
   * Allows customization of how the cell value is displayed.
   */
  cell?: (item: any) => string;

  /**
   * Optional flag indicating if the column supports sorting.
   */
  sort?: boolean;

  /**
   * Optional flag to make the column sticky (fixed during horizontal scroll).
   */
  sticky?: boolean;
}

/**
 * Context information passed to cell rendering functions.
 * Contains metadata about the current row and position to enable contextual rendering.
 */
export interface ICellContext<T = any> {
  /**
   * The current row data object.
   */
  row: T;

  /**
   * The index of the data in the original dataset.
   */
  dataIndex: number;

  /**
   * The index of the row as rendered (may differ due to sorting, filtering, pagination).
   */
  renderIndex: number;

  /**
   * True if this is the first row in the rendered set.
   */
  first: boolean;

  /**
   * True if this is the last row in the rendered set.
   */
  last: boolean;

  /**
   * True if this is an even row (used for styling alternate rows).
   */
  even: boolean;

  /**
   * True if this is an odd row (used for styling alternate rows).
   */
  odd: boolean;
}

/**
 * Defines the possible values used for contextual cell rendering or column content.
 * Can be a simple string, number, array of strings, or functions returning string/number
 * based on the cell context, allowing dynamic content rendering.
 */
export type ContextualValue =
  | string
  | string[]
  | number
  | ((context: ICellContext) => string | number)
  | (string | ((context: ICellContext) => string | number))[];
