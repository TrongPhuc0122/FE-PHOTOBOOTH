import { Component, inject, Injector, signal, viewChild } from '@angular/core';
import { FinanceFundService } from '../services/finance-fund.service';
import {
  MatPaginator,
  PageEvent,
  MatPaginatorModule,
} from '@angular/material/paginator';
import { FinanceFund } from '../models/transaction/finance-fund';
import { filter, map, Observable, Subscription, take, tap } from 'rxjs';
import { HttpContext } from '@angular/common/http';
import { ActivatedRoute } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import {
  NumericPipe,
  SKIP_LOADING,
} from '@next/d-mat-component';
import { FundTransactionTable } from './fund-transaction-table';
import {
  AuthorizeDirective,
  ENABLE_ALERT,
  LoadingStatus,
  TableSearchBarComponent,
  SpinnerComponent,
  PageResult,
} from '@next.client/shared';
import {
  DColumn,
  DNotification,
  DNotificationType,
  DTableModule,
} from '@next.client/d-mat-kit';
import { MatTableDataSource } from '@angular/material/table';
import { DialogForm } from '../utils/dialog-form';
import { MatDialog } from '@angular/material/dialog';

@Component({
  selector: 'finance-fund-table',
  imports: [
    NumericPipe,
    MatButtonModule,
    MatIconModule,
    AuthorizeDirective,
    DTableModule,
    TableSearchBarComponent,
    MatPaginatorModule,
    SpinnerComponent,
  ],
  template: `
    <div class="flex flex-wrap-reverse justify-end gap-2 my-2 sm:mx-2">
      <table-search-bar (search)="fetchBySearchText($event)"></table-search-bar>

      <button
        mat-flat-button
        aria-describedby="Add finance fund button"
        (click)="openForm()"
        authBy="UpdateFinanceFund"
      >
        <mat-icon>add</mat-icon>
        <span class="hidden sm:inline-block" i18n="@@fund.button.add"
          >Lập sổ quỹ</span
        >
      </button>
    </div>

    <section
      class="relative flex-1 bg-[var(--mat-sys-surface)] border-t border-b border-[var(--mat-sys-surface-container-high)]"
    >
      <spinner [hidden]="status() === 'loaded'"></spinner>

      <d-table [columns]="columns()" [dataSource]="dataSource" trackBy="id">
        <tr *matNoDataRow>
          <td [attr.colspan]="columns().length" class="text-center">
            <p class="my-10 text-[var(--mat-sys-outline-variant)]">
              @if (status() === 'loading') {
              <span i18n="@@shared.message.loading">Đang tải...</span> }
              <!--#prettier-ignore-->
              @else {
              <span i18n="@@shared.message.noEntriesFound"
                >Không tìm thấy dữ liệu</span
              >
              }
            </p>
          </td>
        </tr>

        <ng-container dAltHeaderRow="totalValue">
          <span
            *dAltHeaderCellDef="'amount'"
            class="font-bold text-[var(--mat-sys-primary)]"
          >
            {{ totalValue().amount | numeric }}
          </span>
        </ng-container>

        <div
          d-cell
          *dCellDef="'actions'; let fund"
          tdClass="w-fit"
          class="flex justify-end gap-3"
        >
          <button
            class="!min-w-40"
            mat-button
            aria-describedby="Open transaction history button"
            (click)="openTransactionsHistory(fund)"
            [authBy]="['GetPayment', 'GetReceipt']"
            requiredEvery="false"
          >
            <mat-icon>history</mat-icon>
            <span i18n="@@fund.label.transaction">Lịch sử giao dịch</span>
          </button>

          <button
            class="!min-w-32"
            mat-button
            aria-describedby="Edit finance fund button"
            (click)="openForm(fund)"
            authBy="UpdateFinanceFund"
          >
            <mat-icon>edit</mat-icon>
            <span i18n="@@button.edit">Chỉnh sửa</span>
          </button>

          <button
            class="!min-w-24"
            mat-button
            class="error"
            auth="DeleteFinanceFund"
            aria-describedby="Remove finance fund button"
            (click)="remove(fund)"
          >
            <mat-icon>delete</mat-icon>
            <span i18n="@@button.delete">Xóa</span>
          </button>
        </div>
      </d-table>
    </section>

    <mat-paginator
      class="max-sm:mt-2"
      [pageSizeOptions]="[10, 25, 50, 100]"
      (page)="fetchByPage($event)"
    ></mat-paginator>
  `,
  styles: [
    `
      :host {
        @apply h-full flex flex-col;
      }
    `,
  ],
})
export class FinanceFundTable {
  private _service = inject(FinanceFundService);
  private _route = inject(ActivatedRoute);
  private _notification = inject(DNotification);
  private _matPaginator = viewChild.required(MatPaginator);
  private _matDialog = inject(MatDialog);
  private _injector = inject(Injector);

  columns = signal<DColumn<FinanceFund>[]>([
    {
      name: 'name',
      header: $localize`:@@fund.label.name:Tên sổ quỹ`,
    },
    {
      name: 'description',
      header: $localize`:@@shared.label.description:Mô tả`,
    },
    {
      name: 'initialFund',
      header: $localize`:@@fund.label.initialAmount:Quỹ đầu kì`,
    },
    {
      name: 'amount',
      header: $localize`:@@fund.label.amount:Tổng cộng`,
    },
    { name: 'actions', header: '' },
  ]);

  totalValue = signal<{ amount: number }>({ amount: 0 });

  dataSource = new MatTableDataSource<FinanceFund>([]);

  status = signal<LoadingStatus>('idle');

  private _fetchSubscription: Subscription | null = null;

  ngAfterViewInit(): void {
    this.fetchToTable(
      this._route.data.pipe(
        tap(({ data }) => this.totalValue.set(data.totalValue)),
        map(({ data }) => data.pageResult)
      )
    );
  }

  fetchByPage(event: PageEvent): void {
    this.fetchToTable(
      this._service.fetchByPage(
        event,
        new HttpContext().set(SKIP_LOADING, true)
      )
    );
  }

  fetchBySearchText(query: string): void {
    this.fetchToTable(
      this._service.fetchBySearchText(
        query,
        new HttpContext().set(SKIP_LOADING, true)
      )
    );
    this.fetchTotalValue();
  }

  fetchData(): void {
    this.fetchToTable(
      this._service.fetch(new HttpContext().set(SKIP_LOADING, true))
    );
    this.fetchTotalValue();
  }

  remove(fund: FinanceFund): void {
    this._notification.notify({
      type: DNotificationType.Warn,
      message: $localize`:@@shared.message.remove:Bạn đang xóa *${fund.name}*. Hãy xác nhận bên dưới!`,
      action: {
        callback: () => {
          this._service
            .delete(fund.id, new HttpContext().set(ENABLE_ALERT, true))
            .subscribe(() => {
              this.fetchData();
            });
        },
      },
    });
  }

  openForm(source?: FinanceFund): void {
    DialogForm.openFinanceFundForm
      .bind(this._matDialog)(source)
      .afterClosed()
      .pipe(take(1), filter(Boolean))
      .subscribe(() => this.fetchData());
  }

  openTransactionsHistory(fund: FinanceFund): void {
    this._matDialog.open(FundTransactionTable, {
      position: { top: '60px' },
      panelClass: ['lg:!max-w-screen-lg'],
      data: fund,
      injector: this._injector,
    });
  }

  private fetchToTable(pageResult$: Observable<PageResult<FinanceFund>>): void {
    this.status.set('loading');

    this._fetchSubscription?.unsubscribe();
    this._fetchSubscription = pageResult$.subscribe({
      next: (pageResult) => {
        this.dataSource.data = pageResult.data;
        this._matPaginator().length = pageResult.totalCount;
        this._matPaginator().pageIndex = pageResult.index;
        this._matPaginator().pageSize = pageResult.pageSize;
        this.status.set('loaded');
      },
      error: () => this.status.set('loaded'),
    });
  }

  private fetchTotalValue(): void {
    this._service
      .fetchTotalValue(new HttpContext().set(SKIP_LOADING, true))
      .subscribe((response) => {
        this.totalValue.set(response);
      });
  }

  ngOnDestroy(): void {
    this._service.resetParams();
  }
}
