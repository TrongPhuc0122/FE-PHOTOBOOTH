import { MatPaginatorIntl } from '@angular/material/paginator';
import { NumericPipe } from '@next/d-mat-component';

const vietnameseRangeLabel = (
  page: number,
  pageSize: number,
  length: number
) => {
  const numericPipe = new NumericPipe();

  const fromWord = $localize`:@@paginator.text.from:từ`;

  if (length == 0 || pageSize == 0) {
    return `0 ${fromWord} ${length}`;
  }

  length = Math.max(length, 0);

  const startIndex = page * pageSize;

  // If the start index exceeds the list length, do not try and fix the end index to the end.
  const endIndex =
    startIndex < length
      ? Math.min(startIndex + pageSize, length)
      : startIndex + pageSize;

  return `${numericPipe.transform(startIndex + 1)} - ${numericPipe.transform(
    endIndex
  )} ${fromWord} ${numericPipe.transform(length)}`;
};

export function getVietnamesePaginatorIntl() {
  const paginatorIntl = new MatPaginatorIntl();

  paginatorIntl.itemsPerPageLabel = $localize`:@@paginator.label.itemPerPage:Dòng trên một trang:`;
  paginatorIntl.nextPageLabel = $localize`:@@paginator.label.next:Tiếp`;
  paginatorIntl.previousPageLabel = $localize`:@@paginator.label.previous:Trước`;
  paginatorIntl.getRangeLabel = vietnameseRangeLabel;

  return paginatorIntl;
}
