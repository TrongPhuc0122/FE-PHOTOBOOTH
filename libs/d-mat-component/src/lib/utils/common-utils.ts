import { format, isSameDay, isValid } from 'date-fns';
import { Previewer } from '../components';
import { IExcelUploadMapper } from '../models/excel-upload-mapper';
import { catchError, fromEvent, map, Observable } from 'rxjs';
import * as XLSX from 'xlsx-js-style';

export const bytesFormatting = (
  value: number,
  decimals: number = 1
): string => {
  if (value === 0) return '0 Bytes';

  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB'];

  const i = Math.floor(Math.log(value) / Math.log(k));

  return parseFloat((value / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
};

export const getFilePreviewer = (fileType: string): Previewer => {
  if (fileType.includes('application/pdf') || fileType === 'pdf') {
    return Previewer.Pdf;
  } else if (
    fileType.includes(
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ) ||
    fileType.includes('application/msword')
  ) {
    return Previewer.Mammoth;
  } else if (
    fileType.includes(
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ) ||
    fileType.includes('application/vnd.ms-excel') ||
    fileType.includes(
      'application/vnd.openxmlformats-officedocument.presentationml.presentation'
    ) ||
    fileType.includes('application/vnd.ms-powerpoint')
  ) {
    return Previewer.Office;
  } else if (fileType.includes('text/plain')) {
    return Previewer.Mammoth;
  } else if (
    fileType.includes('image/jpg') ||
    fileType.includes('image/jpeg') ||
    fileType.includes('image/png') ||
    fileType.includes('image/gif') ||
    fileType.includes('image/bmp') ||
    fileType.includes('image/webp')
  ) {
    return Previewer.Image;
  } else {
    return Previewer.Url;
  }
};

export const convertToFormData = (
  data: any,
  formData: FormData = new FormData(),
  parentKey: string | null = null
): FormData => {
  if (
    data &&
    typeof data === 'object' &&
    !(data instanceof File) &&
    !(data instanceof Date)
  ) {
    // Iterate over keys if data is an object or array
    Object.entries(data).forEach(([key, value]) => {
      const fullKey = parentKey ? `${parentKey}[${key}]` : key;

      if (value instanceof File) {
        // Append file directly
        formData.append(fullKey, value);
      } else if (value instanceof Date) {
        // Format and append Date
        // formData.append(fullKey, format(value, 'dd/MM/yyyy HH:mm:ss'));
        formData.append(fullKey, value.toISOString());
      } else if (Array.isArray(value)) {
        // Handle arrays (preserve indices)
        if (value.every((item) => item instanceof File)) {
          // If the array is an array of Files, append each file with the same key
          value.forEach((file) => {
            formData.append(`${fullKey}`, file);
          });
        } else {
          // Handle arrays of non-File items
          value.forEach((item, index) => {
            const arrayKey = `${fullKey}[${index}]`;
            convertToFormData(item, formData, arrayKey);
          });
        }
      } else if (typeof value === 'object' && value !== null) {
        // Handle nested objects
        convertToFormData(value, formData, fullKey);
      } else {
        // Append primitive values
        !!value ? formData.append(fullKey, `${value}`) : void {};
      }
    });
  } else if (parentKey) {
    // If data is a primitive value, append it
    !!data ? formData.append(parentKey, data.toString()) : void {};
  }

  return formData;
};

export const focusVia = (input: HTMLInputElement) => {
  setTimeout(() => input.focus(), 0);
};

export const readExcelFile = <T>(
  file: File,
  options: {
    sheet?: string | number; //sheetName or sheet index,
    mapper?: IExcelUploadMapper<T>;
  } = {
    sheet: 0,
  },
  onError?: (error: any) => void,
  onMissingRequired?: (value: any, key: string, index: number) => void
): Observable<(T | undefined)[]> => {
  return new Observable<(T | undefined)[]>((observer) => {
    const reader = new FileReader();

    reader.readAsArrayBuffer(file);

    fromEvent(reader, 'load')
      .pipe(
        map(() => {
          const data = reader.result as ArrayBuffer;
          const workBook: XLSX.WorkBook = XLSX.read(data, { type: 'array' });
          let sheet: XLSX.WorkSheet;
          if (typeof options.sheet === 'string')
            sheet = workBook.Sheets[options.sheet];
          else {
            const sheetName = workBook.SheetNames[options.sheet || 0];
            sheet = workBook.Sheets[sheetName];
          }
          const rawJson: any[] = XLSX.utils.sheet_to_json(sheet, { raw: true });

          const headerMapper = options.mapper?.headerMapper;
          const requiredKeys = options.mapper?.requiredKeys;

          const mappedJson = rawJson.map((row, index) => {
            const mappedRow: Partial<T> = {};

            for (const key in headerMapper) {
              try {
                const targetKey = headerMapper[key];
                const rawValue = row[key] ?? '';

                if (
                  `${rawValue}`.trim() === '' &&
                  requiredKeys?.includes(targetKey as string)
                ) {
                  onMissingRequired?.(row, key, index);
                  return;
                }

                if (options.mapper?.dataMapper?.[targetKey]) {
                  mappedRow[targetKey] =
                    options.mapper?.dataMapper?.[targetKey](rawValue);
                } else {
                  mappedRow[targetKey] = rawValue;
                }
              } catch (error: any) {
                onError?.(error);
              }
            }

            return mappedRow as T;
          });

          observer.next(mappedJson);
          observer.complete();
        }),
        catchError((error) => {
          observer.error(error);
          return error(error);
        })
      )
      .subscribe();
  });
};

export const normalizeString = (str: string) =>
  str
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/\s+/g, '')
    .toLowerCase();

export const isEpochOrInvalidDate = (value: any): boolean => {
  return !isValid(value) || isSameDay(value, new Date(0));
};
