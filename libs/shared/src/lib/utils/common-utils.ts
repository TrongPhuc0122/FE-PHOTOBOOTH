import { Alignment, Workbook, Worksheet } from 'exceljs';
import { saveAs } from 'file-saver';

export type ExcelCellValue = Date | string | number | ExcelHyperlinkCellValue;

export type ExcelHyperlinkCellValue = { text: string; hyperlink: string };

export type ExcelExportOptions = {
  columnWidths: number[];
  filterButtons: boolean[];
  wrapTextColumns: boolean[];
};

export const exportExcel = (
  data: {
    [key: string]: ExcelCellValue;
  }[],
  fileName: string,
  options?: Partial<ExcelExportOptions>
) => {
  const workbook = new Workbook();

  const worksheet = workbook.addWorksheet(fileName);

  addDataRowToExcel(worksheet, data, fileName, options);

  workbook.xlsx.writeBuffer().then((buffer) => {
    const blob = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    saveAs(blob, `${fileName}.xlsx`);
  });
};

const addDataRowToExcel = (
  worksheet: Worksheet,
  data: {
    [key: string]: ExcelCellValue;
  }[],
  fileName: string,
  options?: Partial<ExcelExportOptions>
) => {
  const numFmt = '#,##0';
  const dateFmt = 'dd/mm/yyyy';

  const alignMiddleCenter = {
    horizontal: 'center',
    vertical: 'middle',
  } as Partial<Alignment>;
  const alignMiddle = {
    vertical: 'middle',
  } as Partial<Alignment>;

  if (data.length === 0) return;

  const keyNames = [...new Set(data.flatMap(Object.keys))];
  const columns = keyNames.map((name, index) => ({
    name,
    filterButton: options?.filterButtons?.[index],
  }));

  worksheet.columns = keyNames.map((_, index) => ({
    width: options?.columnWidths?.[index] ?? 16,
  }));

  const titleRow = worksheet.addRow([fileName]);
  const titleCell = titleRow.getCell(1);
  titleCell.font = { bold: true, size: 14 };
  titleCell.alignment = { horizontal: 'center' };
  const lastColumnLetter = worksheet.getColumn(keyNames.length).letter;
  worksheet.mergeCells(`A1:${lastColumnLetter}1`);

  worksheet.addTable({
    name: `Table${worksheet.id}`,
    ref: 'A2',
    headerRow: true,
    style: {
      theme: 'TableStyleLight9',
    },
    columns,
    rows: data.map((row) =>
      keyNames.map((key) => {
        const cellValue = row[key];
        if (
          typeof cellValue === 'object' &&
          'text' in cellValue &&
          'hyperlink' in cellValue
        ) {
          return cellValue.text;
        } else return cellValue;
      })
    ),
  });

  const startRow = 3;
  data.forEach((row, rowIndex) => {
    keyNames.forEach((key, colIndex) => {
      const cellAddress = worksheet
        .getRow(startRow + rowIndex)
        .getCell(colIndex + 1);
      const value = row[key];

      const wrapText = options?.wrapTextColumns?.[colIndex];

      // Hyperlink
      if (
        value &&
        typeof value === 'object' &&
        'text' in value &&
        'hyperlink' in value
      ) {
        cellAddress.value = {
          text: value.text,
          hyperlink: value.hyperlink,
        };
        cellAddress.font = {
          color: { argb: 'FF0000FF' },
          underline: true,
        };
        cellAddress.alignment = { ...alignMiddle, wrapText };
      }

      // Date format
      else if (value instanceof Date) {
        cellAddress.numFmt = dateFmt;
        cellAddress.alignment = { ...alignMiddleCenter, wrapText };
      }

      // Number format
      else if (typeof value === 'number') {
        cellAddress.numFmt = numFmt;
        cellAddress.alignment = { ...alignMiddle, wrapText };
      }

      // Other (text, boolean, etc.)
      else {
        cellAddress.alignment = { ...alignMiddle, wrapText };
      }
    });
  });
};

export const getExcelColumnName = (index: number) => {
  let columnName = '';
  let dividend = index + 1;

  while (dividend > 0) {
    let modulo = (dividend - 1) % 26;
    columnName = String.fromCharCode(65 + modulo) + columnName;
    dividend = Math.floor((dividend - modulo) / 26);
  }

  return columnName;
};

declare global {
  interface Date {
    toLocaleDate(): Date;
  }
}

Date.prototype.toLocaleDate = function (): Date {
  const offset = this.getTimezoneOffset();
  const localTime = this.getTime() - offset * 60 * 1000;

  if (localTime !== this.getTime()) {
    return new Date(localTime);
  }

  return this;
};
