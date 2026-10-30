import { Component, input, output } from '@angular/core';
import { MatMenuModule } from '@angular/material/menu';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { DColumn } from '@next.client/d-mat-kit';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { SelectionModel } from '@angular/cdk/collections';
import { PopoverDirective } from '@next/d-mat-component';

@Component({
  selector: 'table-column-toggler',
  imports: [
    MatMenuModule,
    MatButtonModule,
    MatIconModule,
    MatCheckboxModule,
    PopoverDirective,
  ],
  template: `
    <button
      mat-flat-button
      [matMenuTriggerFor]="menu"
      aria-describedby="Toggle columns menu button"
    >
      <mat-icon>format_list_bulleted</mat-icon>
      <mat-icon class="!absolute top-1/2 right-1 -translate-y-1/2"
        >arrow_drop_down</mat-icon
      >
    </button>

    <mat-menu #menu="matMenu" d-popover>
      <div class="grid grid-cols-2 gap-x-3 p-3">
        @for (column of columns(); track column.header) {
        <mat-checkbox
          [checked]="columnsSelections.isSelected(column.name)"
          (change)="
            columnsSelections.toggle(column.name);
            toggled.emit(columnsSelections.selected)
          "
          >{{ column.header }}</mat-checkbox
        >
        }
      </div>
    </mat-menu>
  `,
})
export class TableColumnTogglerComponent<T> {
  columns = input.required<DColumn<T>[]>();
  toggledColumnsNames = input<string[]>();

  toggled = output<string[]>();

  columnsSelections = new SelectionModel<string>(
    true,
    [],
    true,
    (column1, column2) => column1 === column2
  );

  ngOnInit(): void {
    this.columnsSelections.setSelection(
      ...(this.toggledColumnsNames() ||
        this.columns().map((column) => column.name))
    );
  }
}
