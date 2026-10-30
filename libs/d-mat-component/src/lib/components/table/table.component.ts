import {
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  contentChildren,
  effect,
  HostListener,
  inject,
  input,
  output,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';
import {
  animate,
  state,
  style,
  transition,
  trigger,
} from '@angular/animations';
import { ContextualValue, ICellContext, IColumn } from '../../models/column';
import { CommonModule } from '@angular/common';
import {
  MatTable,
  MatTableDataSource,
  MatTableModule,
} from '@angular/material/table';
import {
  MatPaginator,
  MatPaginatorModule,
  PageEvent,
} from '@angular/material/paginator';
import {
  MatSort,
  MatSortable,
  MatSortModule,
  Sort,
} from '@angular/material/sort';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { PopoverDirective } from '../../directives/popover.directive';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { SelectionModel } from '@angular/cdk/collections';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
  debounceTime,
  distinctUntilChanged,
  filter,
  map,
  Observable,
  scan,
  share,
  startWith,
  Subject,
  switchMap,
  takeWhile,
  tap,
} from 'rxjs';
import { coerceBooleanProperty } from '@angular/cdk/coercion';
import { TableSearchDirective } from '../../directives/table-search.directive';
import {
  ScrollDirective,
  TableColumnDefDirective,
  TableExpandableRowDirective,
  TableGapDirective,
} from '../../directives';
import { TableButtonGroupDirective } from '../../directives/table-button-group.directive';
import { TableNoDataRowDirective } from '../../directives/table-no-data-row.directive';
import { TableAltHeaderDefDirective } from '../../directives/table-alt-header-def.directive';
import { TableHeaderDefDirective } from '../../directives/table-header-def.directive';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { DMatComponentIntl } from '../../models';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatProgressBar } from '@angular/material/progress-bar';
import { BreakpointObserver } from '@angular/cdk/layout';
import { TABLE_INTL } from '../../tokens/d-mat-component-intl-tokens';

class Column implements IColumn {
  columnDef: string = '';
  header?: string;
  cell?: (item: any) => string;
  sort: boolean;
  sticky: boolean;
  template?: TemplateRef<any>;
  headerTemplate?: TemplateRef<any>;
  class: ContextualValue;
  style: ContextualValue;
  headerStyle: string;
  headerClass: string;
  colspan: ContextualValue;
}

interface IAltHeaderRow {
  headers: IAltHeader[];
  columnDefs: string[];
  sticky: boolean;
}

interface IAltHeader {
  columnDef: string;
  template: TemplateRef<any> | null;
  sticky: boolean;
  colspan: number;
  rowspan: number;
  style: ContextualValue;
  class: ContextualValue;
}

/**
 * `d-table` is a fully featured, customizable and signal-based data table component.
 * It supports pagination, sorting, searching, expandable rows, dynamic column visibility,
 * custom header rows, and contextual styling, while also integrating with Angular Material's table system.
 *
 * ## Features
 * - Dynamic columns with template and contextual styling support
 * - Signal-based API for reactivity and performance
 * - Optional features: search box, pagination, stripe rows, sticky headers
 * - Column toggling with persistence
 * - Expandable rows with lazy expansion support
 * - Alternate header rows using custom templates
 * - Keyboard navigation support
 * - Client-side filtering and pagination
 *
 * ## Inputs
 * - `columns`: A list of `IColumn` definitions (required)
 * - `items`: Set via `addItems`, `addItem`, `clearTable` (not a standard input)
 * - `enableSearch`: Toggle default search input
 * - `enablePaginator`: Toggle default paginator element
 * - `enablePaging`: Toggle paging features (event handlers consisting of `searching`, `sorting`, `paging`), as well as enable customize search input
 * - `enableToggleColumn`: Enables column show/hide controls
 * - `hideHeaders`: Hides default headers
 * - `enableStripe`: Enables striped rows
 * - `stickyHeader`: A string of `max-height` style (e.g., `'calc(100% - 300px)'`) to enable sticky header
 * - `tableWrapperClass`: Custom class to apply on the main table
 * - `compareBy`: Function to uniquely identify rows
 * - `initColumnToDisplay`: Initial list of visible columns
 * - `fixedColumns`: List of columns that cannot be toggled
 * - `searchPlaceholder`: Custom text for the search input
 * - `searching`, `sorting`, `paging`: Custom event handlers for search/sort/page
 * - `enableKeyboardNavigation`: Enables arrow-key based row selection
 * - `enableLazyExpand`: Enables lazy expansion logic
 * - `autoExpandSingleRow`: Automatically expands row if only one result
 *
 * ## Outputs
 * - `onColumnToggled`: Emits a list of currently visible columns after toggling
 * - `onExpanded`: Emits the data item that was expanded
 *
 * ## Methods
 * - `addItem(item: T, prepend?: boolean)`: Add a row to the table
 * - `addItems(items: T[], prepend?: boolean)`: Add multiple rows
 * - `removeItem(item: T, refProperty: string)`: Remove an item based on property
 * - `removeItems(predicate)`: Remove items matching a condition
 * - `clearTable()`: Remove all items
 * - `addFilter(filter: Filter)`, `removeFilter(type)`, `clearFilters()`: Manage filters
 * - `toFirstPage()`: Navigate to the first page
 *
 * ## Templates / Directives Supported
 *
 * - `<ng-template dColumnCellDef>`: Define custom cell content for a specific column.
 * - `<ng-template dHeaderCellDef>`: Define custom header content for a specific column.
 * - `<ng-template dAltHeaderCellDef>`: Define custom content for an alternate header cell, used in multi-row headers.
 * - `<ng-template d-alt-header-cell>`: Decorator directive providing styling, colspan, and rowspan for `dAltHeaderCellDef`.
 * - `<ng-template d-column-cell>`: Decorator directive providing styling and colspan for `dColumnCellDef`.
 * - `<ng-template d-header-cell>`: Decorator directive providing styling for `dHeaderCellDef`.
 * - `<ng-template dTableExpandableRow>`: Template for an expandable row body.
 * - `<ng-template dTableNoDataRow>`: Custom content to show when the table has no data.
 * - `<ng-template dTableButtonGroup>`: Right-aligned action button group above the table.
 * - `<ng-template dTableSearcher>`: Custom search bar area placed above the table.
 * - `<ng-template dTableGap>`: Insert a visual gap or separator between sections of the table UI.
 *
 * ## Usage Example:
 * ```html
 * <d-table [columns]="columns">
 *   <ng-template dColumnCellDef="name" let-item>
 *     {{ item.name }}
 *   </ng-template>
 *
 *   <p *dColumnCellDef="'code'; let item" d-column-cell cellClass="text-red-500">
 *     {{ item.code }}
 *   </p>
 *
 *   <ng-template dHeaderCellDef="name">
 *     Name
 *   </ng-template>
 *
 *   <ng-template dTableNoDataRow>
 *     No results found
 *   </ng-template>
 * </d-table>
 * ```
 * ```
 */
@Component({
  selector: 'd-table',
  imports: [
    CommonModule,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    PopoverDirective,
    MatCheckboxModule,
    MatProgressSpinner,
    MatAutocompleteModule,
    ScrollDirective,
    MatProgressBar,
  ],
  template: `
    <div
      #containerOfSearchInputAndButtons="matAutocompleteOrigin"
      matAutocompleteOrigin
      class="relative flex flex-wrap-reverse items-start justify-end"
      [class]="
        buttonGroupDirective() || enableToggleColumn() ? 'gap-2 sm:gap-3' : ''
      "
      [class.mb-3]="
        enableSearch() || buttonGroupDirective() || enableToggleColumn()
      "
    >
      @if (enableSearch()) {
      <div class="relative flex-1 basis-36">
        @if (searchDirective() && enablePaging()) {
        <ng-container
          *ngTemplateOutlet="searchDirective()?.templateRef || null"
        ></ng-container>
        } @else {
        <mat-icon
          class="absolute top-1/2 left-2 -translate-y-1/2 text-[var(--mat-sys-on-surface-variant)]"
        >
          search
        </mat-icon>
        <input
          #input="matAutocompleteOrigin"
          #inputEl
          matAutocompleteOrigin
          class="w-full h-10 ps-8 bg-transparent pe-3 transition-all rounded-3xl border-2 border-[var(--mat-sys-primary)] focus-within:outline-none focus:ring focus:ring-[var(--mat-sys-primary)]/50"
          [placeholder]="searchPlaceholder()"
          (keyup)="!enablePaging() ? applySearch(inputEl.value, inputEl) : null"
          (keydown.enter)="
            enablePaging() ? applySearch(inputEl.value, inputEl) : null
          "
          (input)="querySubject.next(inputEl.value)"
          [matAutocomplete]="panel"
          [matAutocompleteConnectedTo]="
            breakpointChange() ? containerOfSearchInputAndButtons : input
          "
        />

        <mat-autocomplete
          #panel="matAutocomplete"
          [class]="'!rounded-2xl'"
          (onScroll)="nextPageSubject.next()"
          [hideSingleSelectionIndicator]="true"
          (optionSelected)="applySearch($event.option.value, inputEl)"
        >
          @if (searchAutocompleteResource()) { @for (option of
          searchOptionsResult(); track option) {
          <mat-option [value]="option" class="!text-sm">
            {{ option }}
          </mat-option>
          } @if (searchStatus() === 'loading') {
          <mat-option [disabled]="true"></mat-option>
          <mat-progress-bar mode="indeterminate"></mat-progress-bar>
          } }
        </mat-autocomplete>
        }
      </div>
      }

      <div class="flex justify-end gap-3">
        <ng-container
          *ngTemplateOutlet="buttonGroupDirective()?.templateRef || null"
        ></ng-container>

        @if (enableToggleColumn()) {
        <button
          mat-flat-button
          [matMenuTriggerFor]="menu"
          class="!shadow-none"
          aria-describedby="Toggle columns menu button"
        >
          <mat-icon>format_list_bulleted</mat-icon>
          <mat-icon class="!absolute top-1/2 right-1 -translate-y-1/2"
            >arrow_drop_down</mat-icon
          >
        </button>

        <mat-menu #menu="matMenu" d-popover>
          <div class="grid grid-cols-2 gap-x-3 p-3">
            @for (col of columns(); track col.header) {
            <mat-checkbox
              [checked]="
                toggledColumns.isSelected(col.columnDef) ||
                initialColumnsToDisplay()?.includes(col.columnDef)
              "
              (change)="
                toggledColumns.toggle(col.columnDef);
                columnToggled.emit(this.toggledColumns.selected)
              "
              >{{ col.header }}</mat-checkbox
            >
            }
          </div>
        </mat-menu>
        }
      </div>
    </div>

    <ng-container
      *ngTemplateOutlet="gapDirective()?.templateRef || null"
    ></ng-container>

    <div [class]="tableWrapperClass()" class="relative">
      @if (_status() === 'loading') {
      <div
        class="absolute inset-0 grid place-content-center bg-black/10 rounded-xl z-[102]"
        [class]="overlayClass()"
      >
        <mat-spinner [diameter]="40"></mat-spinner>
      </div>
      }
      <div
        class="table-container overflow-x-auto"
        [style.max-height]="stickyHeader()"
      >
        <table
          mat-table
          matSort
          multiTemplateDataRows
          [dataSource]="dataSource"
          (matSortChange)="emitSortChange($event)"
        >
          <!--#region Main Columns-->
          @for (column of columnsWithTemplates(); track column.columnDef) {
          <ng-container
            [matColumnDef]="column.columnDef"
            [sticky]="column.sticky"
          >
            <th
              mat-header-cell
              mat-sort-header
              *matHeaderCellDef
              [disabled]="!column.sort"
              [class]="column.headerClass"
              [style]="column.headerStyle"
            >
              @if(column.headerTemplate) {
              <ng-container
                *ngTemplateOutlet="
                  column.headerTemplate;
                  context: { $implicit: column }
                "
              >
              </ng-container>
              } @else {
              <span [class.text-red-500]="column.header === undefined">
                {{
                  column.header === undefined ? 'UNIMPLEMENTED' : column.header
                }}
              </span>
              }
            </th>

            <td
              mat-cell
              *matCellDef="
                let row;
                dataIndex as dataIndex;
                renderIndex as renderIndex;
                first as first;
                last as last;
                even as even;
                odd as odd
              "
              [class.hidden]="getContextualValue({row, dataIndex, renderIndex, first, last, even, odd}, column.colspan) == 0"
              [attr.colspan]="getContextualValue({row, dataIndex, renderIndex, first, last, even, odd}, column.colspan)"
              [class]="getContextualValue({row, dataIndex, renderIndex, first, last, even, odd}, column.class)"
              [style]="getContextualValue({row, dataIndex, renderIndex, first, last, even, odd}, column.style)"
            >
              @if (column.template) {
              <ng-container
                *ngTemplateOutlet="
                  column.template;
                  context: {
                    $implicit: row,
                    column: column,
                    dataIndex: dataIndex,
                    renderIndex: renderIndex,
                    last: last,
                    first: first,
                    even: even,
                    odd: odd
                  }
                "
              >
              </ng-container>
              } @else if (!!column.cell) {
              <span>{{ column.cell(row) }}</span>
              }
            </td>
          </ng-container>
          }
          <!--#endregion Main Columns-->

          @if (!hideHeaders()) {
          <tr
            mat-header-row
            *matHeaderRowDef="displayedColumns(); sticky: !!stickyHeader"
          ></tr>
          }

          <!--#region Alternative Headers-->
          @for (row of altHeaderRows(); track $index) {
          <tr
            mat-header-row
            *matHeaderRowDef="row.columnDefs; sticky: row.sticky"
          ></tr>
          @for (header of row.headers; track header.columnDef) {
          <ng-container
            [matColumnDef]="header.columnDef"
            [sticky]="header.sticky"
          >
            <th
              mat-header-cell
              *matHeaderCellDef
              [attr.colspan]="header.colspan"
              [attr.rowspan]="header.rowspan"
              [class]="header.class"
              [style]="header.style"
            >
              <ng-container *ngTemplateOutlet="header.template"></ng-container>
            </th>
          </ng-container>
          } }
          <!--#endregion Alternative Headers-->

          <tr
            mat-row
            *matRowDef="let row; let i = dataIndex; columns: displayedColumns()"
            class="transition-all *:!border-b-0"
            [class]="
              expandedItem() === row && expressRowSelection()
                ? '!bg-[var(--mat-sys-surface-variant)]'
                : [
                    enableRowHoverEffect()
                      ? 'hover:!bg-[var(--mat-sys-surface-container)]'
                      : '',
                    enableStripe()
                      ? i % 2 === 0
                        ? '!bg-[var(--mat-sys-surface-container-low)]'
                        : ''
                      : ''
                  ].join(' ')
            "
            (click)="expandedItem.set(expandedItem() === row ? null : row)"
          ></tr>

          <!--#region Expandable Row-->
          <ng-container matColumnDef="expandedDetail">
            <td
              mat-cell
              *matCellDef="let row"
              [attr.colspan]="displayedColumns().length"
              class="!p-0"
              [class]="row === expandedItem() ? 'max-sm:!overflow-visible' : ''"
            >
              <div
                [@detailExpand]="
                  row === expandedItem() ? 'expanded' : 'collapsed'
                "
                class="relative"
              >
                <!--Using an if here in order to prevent render before expand-->
                <!--Using SelectModel, the rendered expansion will not be re-rendered except page changed-->
                <!--If enable lazy expand, only the expanding row rendered-->
                @if (expandedItems.isSelected(row)) {
                <ng-container
                  *ngTemplateOutlet="
                    expandableRowDirective()?.templateRef || null;
                    context: {
                      $implicit: row,
                      expanded: row === expandedItem()
                    }
                  "
                >
                </ng-container>
                }
              </div>
            </td>
          </ng-container>
          <!--#endregion Expandable Row-->

          <tr
            mat-row
            class="bg-[var(--mat-sys-surface-variant) !h-0"
            *matRowDef="let row; columns: ['expandedDetail']"
          ></tr>

          <tr class="mat-row" *matNoDataRow>
            <td
              class="mat-cell"
              [attr.colspan]="displayedColumns().length"
              class="text-center"
            >
              @if (noDataDirective()) {
              <div
                *ngTemplateOutlet="noDataDirective()?.templateRef || null"
              ></div>
              } @else {
              <div class="mt-2 mb-1">{{ tableInlt.noDataRowLabel }}</div>
              }
            </td>
          </tr>
        </table>
      </div>

      @if (enablePaginator()) {
      <mat-paginator
        [pageSizeOptions]="pageSizeOptions()"
        class="border-t border-solid pt-2 sm:pt-0"
        style="border-color: rgba(195, 197, 216, 0.3)"
        (page)="emitPageChange($event)"
        [length]="length()"
      ></mat-paginator>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  animations: [
    trigger('detailExpand', [
      state('collapsed, void', style({ height: '0px', minHeight: '0' })),
      state('expanded', style({ height: '*' })),
      transition(
        'expanded <=> collapsed',
        animate('225ms cubic-bezier(0.4, 0.0, 0.2, 1)')
      ),
    ]),
  ],
  styles: [
    `
      .table-container {
        scrollbar-width: thin; /* Firefox */
      }

      .table-container::-webkit-scrollbar {
        width: 1px; /* Chrome/Safari/Edge */
      }
    `,
  ],
  providers: [
    {
      provide: TABLE_INTL,
      useFactory: (intl: DMatComponentIntl) => intl.getIntl('table'),
      deps: [DMatComponentIntl],
    },
  ],
})
export class TableComponent<T = unknown> {
  protected readonly tableInlt = inject(TABLE_INTL);
  columns = input.required<IColumn[]>();
  enablePaging = input<boolean, boolean | string>(false, {
    transform: (v: string | boolean) => coerceBooleanProperty(v),
  });
  enableToggleColumn = input<boolean, boolean | string>(false, {
    transform: (v: string | boolean) => coerceBooleanProperty(v),
  });
  enableSearch = input<boolean, boolean | string>(true, {
    transform: (v: string | boolean) => coerceBooleanProperty(v),
  });
  enablePaginator = input<boolean, boolean | string>(true, {
    transform: (v: string | boolean) => coerceBooleanProperty(v),
  });
  hideHeaders = input<boolean, boolean | string>(false, {
    transform: (v: string | boolean) => coerceBooleanProperty(v),
  });
  expressRowSelection = input<boolean, boolean | string>(true, {
    transform: (v: string | boolean) => coerceBooleanProperty(v),
  });
  enableRowHoverEffect = input<boolean, boolean | string>(true, {
    transform: (v: string | boolean) => coerceBooleanProperty(v),
  });
  enableStripe = input<boolean, boolean | string>(true, {
    transform: (v: string | boolean) => coerceBooleanProperty(v),
  });
  searchAutocompleteResource =
    input<(startsWith: string | null, page: number) => Observable<string[]>>();
  stickyHeader = input<string | null>(null);
  searchPlaceholder = input<string>(this.tableInlt.searchInputPlaceholder);
  pageSizeOptions = input<number[]>([10, 25, 50, 100]);
  tableWrapperClass = input<string>('');
  overlayClass = input<string>('');
  initialColumnsToDisplay = input<string[] | null>(null); // Which columns should be displayed at the beginning
  // Template using TableColumnDirective used to display content for column with the same columnDef instead of cell -> string
  protected columnDefDirectives = contentChildren(TableColumnDefDirective);
  protected headerDefDirectives = contentChildren(TableHeaderDefDirective);
  protected altHeaderDefDirectives = contentChildren(
    TableAltHeaderDefDirective
  );
  enableLazyExpand = input<boolean, boolean | string>(false, {
    transform: (v: string | boolean) => coerceBooleanProperty(v),
  });
  autoExpandSingleRow = input<boolean, boolean | string>(true, {
    transform: (v: string | boolean) => coerceBooleanProperty(v),
  });
  protected expandableRowDirective = contentChild(TableExpandableRowDirective);
  protected buttonGroupDirective = contentChild(TableButtonGroupDirective);
  protected noDataDirective = contentChild(TableNoDataRowDirective);
  protected searchDirective = contentChild(TableSearchDirective);
  protected gapDirective = contentChild(TableGapDirective);
  enableKeyboardNavigation = input<boolean, boolean | string>(true, {
    transform: (v: string | boolean) => coerceBooleanProperty(v),
  });
  protected readonly paginator = viewChild<MatPaginator>(MatPaginator);
  private readonly _sort = viewChild<MatSort>(MatSort);
  private readonly _table = viewChild(MatTable);

  columnToggled = output<string[]>();
  rowExpanded = output<T>();
  search = output<{ query: string; source?: HTMLInputElement }>();
  sortChange = output<Sort>();
  pageChange = output<PageEvent>();

  protected dataSource: MatTableDataSource<T> = new MatTableDataSource<T>([]);
  protected expandedItem = signal<T | null>(null);
  protected expandedItems = new SelectionModel<T>(
    true,
    [],
    true,
    (a: any, b: any) =>
      'id' in a && 'id' in b
        ? a.id === b.id
        : JSON.stringify(a) == JSON.stringify(b)
  );
  protected _status = signal<'idle' | 'loading' | 'loaded'>('idle');

  itemExpanded = effect(() => {
    const itemOnChange = this.expandedItem();

    if (itemOnChange) {
      this.expandedItems.select(itemOnChange);
    }

    if (this.enableLazyExpand()) {
      setTimeout(() => {
        this.expandedItems.deselect(
          ...this.expandedItems.selected.filter(
            (i) =>
              !itemOnChange || !this.expandedItems.compareWith!(i, itemOnChange)
          )
        );
      }, 500);
    }
  });

  protected length = signal<number>(0);

  protected toggledColumns = new SelectionModel(
    true,
    [],
    true,
    (a: string, b: string): boolean => a === b
  );

  private _sortEventEnabled = true;

  private readonly _toggledColumns = toSignal(
    this.toggledColumns.changed.pipe(map((_) => this.toggledColumns.selected))
  );

  private readonly _breakpointObserver = inject(BreakpointObserver);

  protected readonly breakpointChange = toSignal(
    this._breakpointObserver
      .observe('(max-width: 640px)')
      .pipe(map((e) => e.matches))
  );
  protected readonly querySubject = new Subject<string>();
  private readonly _query$ = this.querySubject.asObservable().pipe(
    filter((_) => !!this.searchAutocompleteResource()),
    takeUntilDestroyed(),
    debounceTime(200),
    distinctUntilChanged()
  );
  protected readonly nextPageSubject = new Subject<void>();
  private readonly _nextPage$ = this.nextPageSubject.asObservable().pipe(
    filter((_) => !!this.searchAutocompleteResource()),
    takeUntilDestroyed(),
    debounceTime(200)
  );
  protected readonly searchOptionsResult = signal<string[]>([]);
  protected readonly searchStatus = signal<'idle' | 'loading' | 'loaded'>(
    'idle'
  );

  protected toggledColumnsInit = effect(() =>
    this.toggledColumns.select(...(this.initialColumnsToDisplay() || []))
  );

  displayedColumns = computed(() => {
    if (this.enableToggleColumn()) {
      const toggledColumns = this._toggledColumns() || [];

      const displayColumns = [
        ...this.columns()
          .map((c) => c.columnDef)
          .filter((c) => toggledColumns.includes(c)),
      ];

      return displayColumns;
    } else return this.columns().map((c) => c.columnDef);
  });

  protected columnsWithTemplates = computed(() =>
    this.columns().map((col) => {
      const column: Partial<Column> = { ...col };

      const matchTemplate = this.columnDefDirectives().find(
        (template) => template.columnDef() === column.columnDef
      );

      // Map column templates
      column.template = matchTemplate?.templateRef;
      column.style = matchTemplate?.style?.();
      column.class = matchTemplate?.class?.();
      column.colspan = matchTemplate?.colspan?.() ?? 1;

      const matchHeaderTemplate = this.headerDefDirectives().find(
        (template) => template.columnDef() === column.columnDef
      );

      // Map header templates
      column.headerTemplate = matchHeaderTemplate?.templateRef;
      column.sticky = matchHeaderTemplate?.sticky?.() || column.sticky;
      column.headerStyle = matchHeaderTemplate?.style?.() || '';
      column.headerClass = matchHeaderTemplate?.class?.() || '';

      return column as Column;
    })
  );

  protected altHeaderRows = computed(() => {
    const rows: IAltHeaderRow[] = [];
    const templates = this.altHeaderDefDirectives();
    const displayColumnDefs = this.displayedColumns();

    // Group headers to rows
    const headerRowed = new Map<string, Partial<IAltHeader>[]>();

    templates.forEach((template) => {
      const columnDef = template.columnDef();

      if (!headerRowed.has(columnDef)) {
        headerRowed.set(columnDef, []);
      }
      headerRowed.get(columnDef)!.push({
        template: template.templateRef,
        columnDef: columnDef,
        sticky: !!template.sticky?.(),
        colspan: template.colspan?.() ?? 1,
        rowspan: template.rowspan?.() ?? 1,
        style: template.style?.(),
        class: template.class?.(),
      });
    });

    let numberOfRows = 0;
    displayColumnDefs.forEach((columnDef) => {
      const row = headerRowed.get(columnDef) || [];
      numberOfRows = Math.max(numberOfRows, row.length);
    });

    for (let i = 0; i < numberOfRows; i++) {
      const headers: IAltHeader[] = displayColumnDefs
        .map((columnDef: string, index: number) => {
          const row = headerRowed.get(columnDef) || [];
          const header: IAltHeader | undefined = (row as IAltHeader[])[i];
          // If rowspan or colspan === 0, then it should not be displayed,
          // Or if the header is undefined, then it should be replaced with the placeholder-header
          return !header || (header?.colspan && header?.rowspan)
            ? {
                template: header?.template,
                columnDef: `${columnDef}-r${i}-c${index}`, //row --> i; column --> index
                sticky: !!header?.sticky,
                colspan: header?.colspan,
                rowspan: header?.rowspan ?? 1,
                style: header?.style,
                class: header?.class,
              }
            : undefined;
        })
        .filter((h) => !!h);

      rows.push({
        headers: headers,
        columnDefs: headers.map((h) => h.columnDef),
        sticky: headers.some((h) => !!h.sticky),
      });
    }

    //MatTable does not automatically render the new <tr> elements;
    this._table()?.renderRows();
    return rows;
  });

  protected displayData = effect(() => {
    this.dataSource.data = this._items();
    this.dataSource.sort = this._sort() || null;
    this.dataSource.paginator =
      this.enablePaginator() && !this.enablePaging()
        ? this.paginator() || null
        : null;

    // Automatically expand the only row in the table if there is an expandable template
    if (
      this.autoExpandSingleRow() &&
      this._items().length === 1 &&
      this.expandableRowDirective()
    ) {
      setTimeout(() => this.expandedItem.set(this._items()[0]), 500);
    }
  });

  constructor() {
    this.getSuggestionsByQuery();
  }

  ngOnInit(): void {
    if (this.searchDirective() && !this.enablePaging()) {
      console.warn(
        'TableComponent: SearchDirective only works on paging table, please set `enablePaging` to true so as to use custom search input'
      );
    }
  }

  protected getContextualValue(
    context: ICellContext,
    expr: ContextualValue
  ): string | number {
    if (!expr) return '';

    const entries = Array.isArray(expr) ? expr : [expr];

    return entries
      .map((entry) => (typeof entry === 'function' ? entry(context) : entry))
      .filter((entry) => entry || entry === 0)
      .join(' ');
  }

  protected applySearch(query: string, source: HTMLInputElement): void {
    this.search.emit({ query, source });

    if (!this.enablePaging()) {
      this.dataSource.filter = query.trim().toLowerCase();

      if (this.dataSource.paginator) {
        this.dataSource.paginator.firstPage();
      }
    }
  }

  protected emitSortChange(event: Sort): void {
    if (this._sortEventEnabled) this.sortChange.emit(event);
  }

  protected emitPageChange(event: PageEvent): void {
    this.pageChange.emit(event);

    if (this.enablePaging()) {
      this.expandedItems.clear();
    }
  }

  protected onPanelOpened(): void {}

  @HostListener('window:keydown', ['$event'])
  protected handleKeyboardEvent(event: KeyboardEvent) {
    if (!this.enableKeyboardNavigation()) return;

    const tagName = (event.target as HTMLElement).tagName.toLowerCase();
    if (tagName === 'input' || tagName === 'textarea') return;

    if (event.key === 'ArrowLeft') {
      this.paginator()?.previousPage();
    }

    if (event.key === 'ArrowRight') {
      this.paginator()?.nextPage();
    }
  }

  //#region Service Methods
  private _items = signal<T[]>([]);

  get items() {
    return computed(() => this._items());
  }

  addItem(item: T, prepend: boolean = true): void {
    this._items.update((items: T[]) =>
      prepend ? [item].concat(items) : [...items].concat(item)
    );
  }

  addItems(items: T[], prepend: boolean = true): void {
    this._items.update((existingItems: T[]) =>
      prepend ? items.concat(existingItems) : [...existingItems].concat(items)
    );
  }

  removeItems(
    expression: (item: T, index: number, items: T[]) => boolean
  ): void {
    this._items.update((items: T[]) => [
      ...items.filter((item, index, items) => !expression(item, index, items)),
    ]);
  }

  clearTable(): void {
    this._items.set([]);
  }

  set totalItems(length: number) {
    this.length.set(length);
  }

  get totalItems(): number {
    return this.enablePaging() ? this.length() : this.items.length;
  }

  sort(sortable: MatSortable, emitEvent: boolean = true): void {
    if (this._sort()) {
      if (!emitEvent) this._sortEventEnabled = false;

      this._sort()!.sort(sortable);

      this._sortEventEnabled = true;
    }
  }

  set pageIndex(index: number) {
    if (this.paginator()) {
      this.paginator()!.pageIndex = index;
    }
  }

  set pageSize(pageSize: number) {
    if (this.paginator()) {
      this.paginator()!.pageSize = pageSize;
    }
  }

  get status() {
    return this._status() as 'loading' | 'loaded';
  }

  set status(status: 'loading' | 'loaded') {
    this._status.set(status);
  }
  //#endregion

  //#region Private methods
  private getSuggestionsByQuery(): void {
    this._query$
      .pipe(
        filter((q) => typeof q === 'string'),
        this.getSearchOptionsResult()
      )

      .subscribe((options: string[]) => this.searchOptionsResult.set(options));
  }

  private getSearchOptionsResult(): (
    query$: Observable<string>
  ) => Observable<string[]> {
    return (query$: Observable<string>) =>
      query$.pipe(
        switchMap((query: string) => {
          let currentPage = 0;

          return this._nextPage$.pipe(
            startWith(0),
            map((_) => currentPage),
            distinctUntilChanged(),
            tap((_) => this.searchStatus.set('loading')),
            switchMap((_) =>
              (
                this.searchAutocompleteResource() as (
                  startsWith: string | null,
                  page: number
                ) => Observable<string[]>
              )(query, currentPage)
            ),
            tap((_) => {
              currentPage++;
              this.searchStatus.set('loaded');
            }),
            takeWhile((options: string[]) => options.length > 0, true),
            scan(
              (options: string[], newOptions: string[]) =>
                options.concat(newOptions),
              []
            ),
            share()
          );
        })
      );
  }
  //#endregion
}
