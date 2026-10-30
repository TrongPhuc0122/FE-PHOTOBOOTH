import { Component, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import {
  MapPipe,
  PopoverDirective,
  SelectModule,
  SKIP_LOADING,
} from '@next/d-mat-component';
import { AccountService } from '../../services/account.service';
import { filter, map, Observable, Subscription, take } from 'rxjs';
import {
  MatPaginator,
  MatPaginatorModule,
  PageEvent,
} from '@angular/material/paginator';
import { HttpContext } from '@angular/common/http';
import { Account } from '../../models/account/account';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatMenuModule } from '@angular/material/menu';
import { SelectOptions } from '../../utils/select-options';
import { MatSelectModule } from '@angular/material/select';
import {
  IOption,
  LoadingStatus,
  TableSearchBarComponent,
  SpinnerComponent,
  PageResult,
} from '@next.client/shared';
import { Branch } from '../../models/company/branch';
import {
  DColumn,
  DNotification,
  DNotificationType,
  DTableModule,
} from '@next.client/d-mat-kit';
import { MatTableDataSource } from '@angular/material/table';
import { MatDialog } from '@angular/material/dialog';
import { DialogForm } from '../../utils/dialog-form';

@Component({
  selector: 'account-table',
  imports: [
    DTableModule,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
    MapPipe,
    MatMenuModule,
    PopoverDirective,
    MatSelectModule,
    SelectModule,
    TableSearchBarComponent,
    SpinnerComponent,
    MatPaginatorModule,
  ],
  template: `
    <section class="flex flex-wrap-reverse justify-end gap-2 mb-2">
      <table-search-bar (search)="fetchBySearchText($event)"></table-search-bar>

      <button
        mat-flat-button
        aria-describedby="Add account button"
        (click)="openForm()"
      >
        <mat-icon>add</mat-icon>
        <span class="max-sm:hidden" i18n="@@accout.button.add"
          >Thêm tài khoản</span
        >
      </button>
    </section>

    <section
      class="relative border-t border-b border-[var(--mat-sys-surface-container-high)]"
    >
      <spinner [hidden]="status() === 'loaded'"></spinner>

      <d-table [columns]="columns()" [dataSource]="dataSource" trackBy="id">
        <tr *matNoDataRow>
          <td [attr.colspan]="columns().length" class="text-center">
            <p class="my-10 text-[var(--mat-sys-outline-variant)]">
              @if (status() === 'loading') {
              <span i18n="@@shared.message.loading">Đang tải...</span>
              }
              <!--#prettier-ignore-->
              @else {
              <span i18n="@@shared.message.noEntriesFound"
                >Không tìm thấy dữ liệu</span
              >
              }
            </p>
          </td>
        </tr>

        <!--#region Cell Templates-->
        <span
          *dCellDef="'email'; let account"
          [class]="
            account.emailConfirmed
              ? 'text-[var(--mat-extended-color-success-color)]'
              : 'text-[var(--mat-sys-error)]'
          "
        >
          {{ account.email }}
        </span>

        <div class="flex gap-2" *dCellDef="'groups'; let account">
          @for (group of account.groups; track group; let index = $index) { @if
          ($index > 3) { } @else {
          <div
            class="relative px-3 py-2 w-fit text-[var(--mat-sys-primary)] font-medium text-nowrap
                      before:absolute before:inset-0 before:rounded-full before:bg-[var(--mat-sys-primary)] before:opacity-[0.08]"
            [matTooltip]="
              $index === 3 && account.groups?.length > 3
                ? (account.groups | map : 'name' : 3)
                : ''
            "
          >
            {{
              $index === 3
                ? '+' + (account.groups?.length - $index).toString()
                : group.name
            }}
          </div>
          } }
        </div>

        <div class="flex gap-2" *dCellDef="'branches'; let account">
          @for (branch of account.branches; track branch; let index = $index) {
          @if ($index > 3) { } @else {
          <div
            class="relative px-3 py-2 w-fit text-[var(--mat-sys-primary)] font-medium text-nowrap
                      before:absolute before:inset-0 before:rounded-full before:bg-[var(--mat-sys-primary)] before:opacity-[0.08]"
            [matTooltip]="
              $index === 3 && account.branches?.length > 3
                ? (account.branches | map : 'name' : 3)
                : ''
            "
          >
            {{
              $index === 3
                ? '+' + (account.branches?.length - $index).toString()
                : branch.name
            }}
          </div>
          } }
        </div>

        <div class="flex justify-end gap-2" *dCellDef="'actions'; let account">
          <button
            class="!min-w-32"
            mat-button
            aria-describedby="Update button"
            #menuTrigger="matMenuTrigger"
            [matMenuTriggerFor]="menuBranches"
            (menuOpened)="
              setBranchSelectedValue(account); branchSelect.openPanel()
            "
          >
            <span i18n="@@account.button.branches"
              >Chỉnh sửa quyền truy cập</span
            >

            <mat-menu d-popover #menuBranches [xPosition]="'before'">
              <mat-form-field>
                <mat-label i18n="@@shared.label.branch">Chi nhánh</mat-label>
                <mat-select
                  #branchSelect="dSelect"
                  d-select
                  [options]="selectOptions.branch"
                  [(value)]="branchSelectValue"
                  filterKey="text"
                  validatorKey="value"
                  multiple="true"
                  (optionsUpdated)="branchOptions.set($event)"
                  (selectionChange)="
                    updateAccessibleBranches(account, $event.value)
                  "
                  (closed)="menuTrigger.closeMenu()"
                >
                  <mat-select-trigger>
                    {{ branchSelectValue | map : 'text' }}
                  </mat-select-trigger>

                  <mat-option>
                    <d-select-search-input
                      placeholder="Tìm kiếm"
                      i18n-placeholder="@@shared.placeholder.search"
                    ></d-select-search-input>
                  </mat-option>

                  @for (option of branchOptions(); track option.value) {
                  <mat-option [value]="option">
                    {{ option.text }}
                  </mat-option>
                  }
                </mat-select>
              </mat-form-field>
            </mat-menu>
          </button>

          <button
            class="error"
            mat-button
            aria-describedby="Remove button"
            (click)="remove(account)"
          >
            <span i18n="@@button.delete">Xóa</span>
          </button>
        </div>
        <!--#endregion-->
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
        @apply p-2 !pt-1 sm:p-4;
      }
    `,
  ],
})
export class AccountTable {
  private _route = inject(ActivatedRoute);
  private _service = inject(AccountService);
  private _notification = inject(DNotification);
  readonly selectOptions = inject(SelectOptions);
  private _matPaginator = viewChild.required(MatPaginator);
  private _matDialog = inject(MatDialog);

  openBranchForm = DialogForm.openBranchForm.bind(this._matDialog);

  branchSelectValue: IOption[] = [];

  branchOptions = signal<IOption[]>([]);

  columns = signal<DColumn<Account>[]>([
    {
      name: 'userName',
      header: $localize`:@@account.label.username:Tên tài khoản`,
    },
    {
      name: 'fullName',
      header: $localize`:@@acount.label.fullname:Tên hiển thị`,
    },
    { name: 'email', header: 'Email' },
    {
      name: 'groups',
      header: $localize`:@@shared.label.role:Vai trò`,
    },
    {
      name: 'branches',
      header: $localize`:@@account.label.branches:Chi nhánh truy cập`,
    },
    { name: 'actions', header: '' },
  ]);

  status = signal<LoadingStatus>('idle');

  dataSource = new MatTableDataSource<Account>([]);

  private _fetchSubscription: Subscription | null = null;

  ngAfterViewInit(): void {
    this.fetchToTable(this._route.data.pipe(map(({ response }) => response)));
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
  }

  fetchData(): void {
    this.fetchToTable(
      this._service.fetch(new HttpContext().set(SKIP_LOADING, true))
    );
  }

  setBranchSelectedValue(account: Account): void {
    this.branchSelectValue = account.branches.map((b) => ({
      text: b.name,
      value: b.id,
      ref: b,
    }));
  }

  updateAccessibleBranches(account: Account, options: IOption<Branch>[]): void {
    this._service
      .updateAccessibleBranches(
        account.id,
        { branchIds: options.map((o) => o.value) },
        new HttpContext().set(SKIP_LOADING, true)
      )
      .subscribe((response) => {
        account.branches = options.map((o) => o.ref!);
      });
  }

  remove(account: Account): void {
    this._notification.notify({
      type: DNotificationType.Warn,
      message: $localize`:@@account.message.remove:Bạn đang xóa tài khoản *${account.userName} - ${account.fullName}*. Hãy xác nhận bên dưới!`,
      action: {
        callback: () =>
          this._service.delete(account.id).subscribe(() => this.fetchData()),
      },
    });
  }

  openForm(source?: Account): void {
    DialogForm.openAccountForm
      .bind(this._matDialog)(source)
      .afterClosed()
      .pipe(take(1), filter(Boolean))
      .subscribe(() => this.fetchData());
  }

  private fetchToTable(pageResult$: Observable<PageResult<Account>>): void {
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

  ngOnDestroy(): void {
    this._service.resetParams();
  }
}
