/**
 * Defines the structure of a column to be exported in an Excel sheet.
 * This interface allows fine-grained control over how each column is displayed, including formatting, alignment, and custom data extraction.
 */
export interface IExcelColumn {
  /**
   * The header text that will be displayed at the top of the column in the Excel sheet.
   */
  header: string;

  /**
   * A function that receives the current data row (`item`) and returns the value to be displayed in the cell.
   * This allows transformation or formatting of raw data before export.
   *
   * Example:
   * ```ts
   * cell: item => `${item.firstName} ${item.lastName}`
   * ```
   */
  cell: (item: any) => string | number | Date | null;

  /**
   * Optional. Sets the width of the column in characters.
   */
  colSize?: number;

  /**
   * Optional. Custom border styling for the column.
   * If set to `true`, default border styles are applied.
   * If an object is provided, it should follow the `IExcelBorder` structure for custom styling.
   */
  border?: IExcelBorder | boolean;

  /**
   * Optional. Font styling for all cells in this column.
   * Follows the structure of `IExcelFont`.
   */
  font?: IExcelFont;

  /**
   * Optional. Text alignment configuration for cells in this column.
   * Follows the structure of `IExcelAlignment`.
   */
  alignment?: IExcelAlignment;

  /**
   * Optional. Explicit Excel cell type.
   * This can be used to force a column to be treated as a `string`, `number`, `date`, etc.
   */
  type?: ExcelType;
}

export enum ExcelType {
    Error = 'e',
    Boolean = 'b',
    Number = 'n',
    Date = 'd',
    Text = 's',
    Stub = 'z'
}

export interface IExcelAlignment {
    horizontal?: 'center' | 'left' | 'right',
    vertical?: 'center' | 'top' | 'bottom',
    wrapText?: boolean,
    textRotation?: number
}

export interface IExcelBorder {
    top?: IBorder,
    bottom?: IBorder,
    left?: IBorder,
    right?: IBorder,
}

export interface IExcelFont {
    bold?: boolean,
    color?: IColor,
    italic?: boolean,
    name?: string,
    strike?: boolean,
    sz?: number,
    underline?: boolean,
    vertAlign?: 'superscript' | 'subscript'
}

export interface IBorder {
    style?: 'dashDotDot' | 'dashDot' | 'dashed' | 'dotted' | 'hair' | 'mediumDashDotDot' | 'mediumDashDot' | 'mediumDashed' |
            'medium' | 'slantDashDot' | 'thick' | 'thin';
    color?: IColor,
}

export interface IColor {
    rgb?: string,
}
