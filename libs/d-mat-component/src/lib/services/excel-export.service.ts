import { Injectable } from '@angular/core';
import { ExcelType, IExcelColumn } from '../models/excel-column';
import * as FileSaver from 'file-saver';
import * as XLSX from 'xlsx-js-style';

/**
 * Service responsible for exporting tabular data to an Excel file and triggering a file download in the browser.
 *
 * This service provides built-in styling for title, headers, and cell content.
 * It uses default alignment, font, and border styles to ensure consistent formatting.
 *
 * ### Features:
 * - Customizable cell alignment, font, and border styling
 * - Automatically formats headers and title rows
 * - Allows specifying columns to export through `IExcelColumn` definitions
 * - Exports the final Excel workbook and triggers download directly in the browser
 *
 * ### Usage Example:
 * ```ts
 * const excelService = inject(ExcelExportService);
 * const columns: IExcelColumn[] = [
 *   {
 *     header: 'Name',
 *     cell: item => item.name
 *   },
 *   {
 *     header: 'Email',
 *     cell: item => item.email
 *   }
 * ];
 * excelService.exportExcel(dataArray, columns, 'Users Report');
 * ```
 *
 * @exportedFileName Optional file name (without extension); defaults to a timestamped name if not provided.
 */
@Injectable({
  providedIn: 'root',
})
export class ExcelExportService {
  fileType =
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8';
  fileExtension = '.xlsx';
  defaultSettings = {
    alignment: {
      horizontal: 'center',
      vertical: 'center',
      wrapText: true,
    },
    border: {
      top: {
        style: 'thin',
        color: { rgb: '000000' },
      },
      bottom: {
        style: 'thin',
        color: { rgb: '000000' },
      },
      left: {
        style: 'thin',
        color: { rgb: '000000' },
      },
      right: {
        style: 'thin',
        color: { rgb: '000000' },
      },
    },
    font: {
      bold: false,
      color: { rgb: '000000' },
      italic: false,
      name: 'Calibri',
      strike: false,
      sz: 12,
      underline: false,
    },
  };

  cellAlignment = {
    horizontal: 'left',
    vertical: 'center',
    wrapText: true,
  };

  titleCellStyle = {
    font: {
      sz: 18,
      bold: true,
      color: { rgb: '000000' },
    },
    alignment: {
      horizontal: 'left',
      vertical: 'center',
    },
    border: {
      top: {
        style: 'thin',
        color: { rgb: '000000' },
      },
      bottom: {
        style: 'thin',
        color: { rgb: '000000' },
      },
      left: {
        style: 'thin',
        color: { rgb: '000000' },
      },
      right: {
        style: 'thin',
        color: { rgb: '000000' },
      },
    },
  };

  headerFontSize: number = 12;

  constructor() {}

  exportExcel(
    data: any[],
    excelColumns: IExcelColumn[],
    fileName?: string
  ): void {
    const rowOffset = fileName ? 2 : 1; //Row tính theo excel (đếm từ 1 2 3)

    const wscols: XLSX.ColInfo[] = excelColumns.map((col) => ({
      wch: col.colSize || 18,
    }));

    const sheetData = data.map((item) => {
      const rowData: { [key: string]: any } = {};
      excelColumns.forEach((col) => {
        rowData[col.header] = col.cell(item);
      });
      return rowData;
    });
    if (fileName)
      //Có tên file thì mới chừa row đầu tiên
      sheetData.unshift({});

    const ws: XLSX.WorkSheet = XLSX.utils.json_to_sheet(sheetData);

    if (fileName) {
      const titleCellAddress = XLSX.utils.encode_cell({ r: 0, c: 0 });
      ws[titleCellAddress] = { t: 's', v: fileName };

      // Merge the title row cells to span across all columns
      ws['!merges'] = [
        { s: { r: 0, c: 0 }, e: { r: 0, c: excelColumns.length - 1 } },
      ];
      ws[titleCellAddress].s = this.titleCellStyle;
    }

    // Apply styles to the header row and each column's data cells
    excelColumns.forEach((col, colIndex) => {
      // Apply header style
      const headerCellAddress = XLSX.utils.encode_cell({
        r: rowOffset - 1,
        c: colIndex,
      });
      const headerCellStyle = {
        font: {
          sz: this.headerFontSize,
          bold: true,
          color: col.font?.color,
        },
        fill: {
          fgColor: { rgb: 'D9D9D9' },
        },
        alignment: this.defaultSettings.alignment,
        border: this.defaultSettings.border,
      };

      if (!ws[headerCellAddress])
        ws[headerCellAddress] = { t: ExcelType.Text, v: col.header };
      ws[headerCellAddress].s = headerCellStyle;

      // Apply style to each data cell in the column
      for (
        let rowIndex = rowOffset;
        rowIndex <= data.length + (fileName ? 1 : 0);
        rowIndex++
      ) {
        const cellAddress = XLSX.utils.encode_cell({
          r: rowIndex,
          c: colIndex,
        });
        const cellStyle = {
          font: col.font ?? this.defaultSettings.font,
          border: col.border ?? this.defaultSettings.border,
          alignment: col.alignment ?? this.cellAlignment,
        };

        const cellValue = col.cell(data[rowIndex - rowOffset]);

        ws[cellAddress] = {
          t: cellValue ? col.type ?? 's' : 's',
          v: cellValue != null && cellValue != undefined ? cellValue : '',
        };
        ws[cellAddress].s = cellStyle;

        // If value in cell is http link
        if (
          typeof ws[cellAddress].v === 'string' &&
          ws[cellAddress].v.includes('http')
        ) {
          const shortText = 'Link';
          const url = ws[cellAddress].v;
          ws[cellAddress] = {
            t: 's',
            v: shortText,
            l: { Target: url },
          };
          let styles = JSON.parse(JSON.stringify(cellStyle));
          styles.font.underline = true;
          styles.font.italic = true;
          styles.font.color = { rgb: '3737d1' };
          ws[cellAddress].s = styles;
        }
      }
    });

    ws['!cols'] = wscols;

    const wb: XLSX.WorkBook = { Sheets: { data: ws }, SheetNames: ['data'] };
    const excelBuffer: any = XLSX.write(wb, {
      bookType: 'xlsx',
      type: 'array',
    });

    this.saveExcelFile(excelBuffer, fileName ?? 'Excel File');
  }

  private saveExcelFile(buffer: any, fileName: string): void {
    const data: Blob = new Blob([buffer], { type: this.fileType });
    FileSaver.saveAs(data, fileName + this.fileExtension);
  }
}
