import { AuthorizeDirective } from '@next.client/shared';
import { Permissions } from '../../utils/permissions';
import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpContext, HttpErrorResponse } from '@angular/common/http';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog } from '@angular/material/dialog';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatTableDataSource } from '@angular/material/table';
import { filter, take } from 'rxjs';
import { ENABLE_ERROR_ALERT, SpinnerComponent, TableSearchBarComponent } from '@next.client/shared';
import { DColumn, DTableModule } from '@next.client/d-mat-kit';
import { AccountService } from '../../services/account.service';
import { Account } from '../../models/account/account';
import { AccountForm } from '../../components/account-form';
import { AuthService } from '../../services/auth.service';

/** Danh sách tài khoản: GET/POST/DELETE /api/Accounts. */
@Component({
  selector: 'account-table',
  imports: [
        AuthorizeDirective,
    DTableModule,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
    MatPaginatorModule,
    TableSearchBarComponent,
    SpinnerComponent,
  ],
  template: `
    <section class="flex flex-wrap-reverse justify-end gap-2 mb-2">
      <table-search-bar (search)="search($event)"></table-search-bar>
      <button *authBy="P.UserWrite" mat-flat-button (click)="openForm()">
        <mat-icon>add</mat-icon>
        <span i18n="@@photobooth.addAccount" class="max-sm:hidden">Thêm tài khoản</span>
      </button>
    </section>

    @if (errorMessage()) {
      <p class="mb-2 rounded-lg bg-[var(--mat-sys-error-container)] px-4 py-3 text-sm text-[var(--mat-sys-on-error-container)]">
        {{ errorMessage() }}
      </p>
    }

    <section class="relative border-t border-b border-[var(--mat-sys-surface-container-high)]">
      <spinner [hidden]="!loading()"></spinner>

      <d-table [columns]="columns" [dataSource]="dataSource" trackBy="id">
        <tr *matNoDataRow>
          <td [attr.colspan]="columns.length" class="text-center">
            <p i18n="@@photobooth.noDataFound" class="my-10 text-[var(--mat-sys-outline-variant)]">Không tìm thấy dữ liệu</p>
          </td>
        </tr>

        <ng-container *dCellDef="'userName'; let account">
          <span class="font-medium">{{ account.userName }}</span>
          @if (account.id === currentUserId()) {
            <span i18n="@@photobooth.you" class="ml-1 text-xs text-[var(--mat-sys-primary)]">(bạn)</span>
          }
        </ng-container>

        <ng-container *dCellDef="'email'; let account">
          @if (account.email) {
            {{ account.email }}
            @if (account.emailConfirmed) {
              <mat-icon class="!h-4 !w-4 !text-base align-middle text-green-600" i18n-matTooltip="@@photobooth.emailConfirmed" matTooltip="Đã xác nhận email">verified</mat-icon>
            }
          } @else {
            -
          }
        </ng-container>

        <ng-container *dCellDef="'roles'; let account">
          @for (role of account.roles ?? []; track role.id) {
            <span class="whitespace-nowrap mr-1 rounded-lg bg-[var(--mat-sys-secondary-container)] px-2 py-0.5 text-xs">{{ role.name }}</span>
          } @empty {
            <span class="text-[var(--mat-sys-outline)]">-</span>
          }
        </ng-container>

        <ng-container *dCellDef="'actions'; let account">
          <button *authBy="P.UserDelete"
            mat-icon-button
            class="!text-red-600"
            i18n-matTooltip="@@photobooth.deleteAccount" matTooltip="Xóa tài khoản"
            [disabled]="account.id === currentUserId() || deletingId() === account.id"
            (click)="delete(account)"
          >
            <mat-icon>delete</mat-icon>
          </button>
        </ng-container>
      </d-table>
    </section>

    <mat-paginator
      [length]="totalCount()"
      [pageIndex]="pageIndex()"
      [pageSize]="pageSize()"
      [pageSizeOptions]="[10, 25, 50]"
      (page)="onPage($event)"
    ></mat-paginator>
  `,
})
export class AccountTable implements OnInit {
    readonly P = Permissions;
  private readonly _service = inject(AccountService);
  private readonly _dialog = inject(MatDialog);
  private readonly _destroyRef = inject(DestroyRef);

  readonly currentUserId = computedUserId(inject(AuthService));
  readonly dataSource = new MatTableDataSource<Account>([]);
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly deletingId = signal<string | null>(null);
  readonly totalCount = signal(0);
  readonly pageIndex = signal(0);
  readonly pageSize = signal(10);
  private _search = '';

  readonly columns: DColumn<Account>[] = [
    { name: 'userName', header: $localize`:@@photobooth.username:Tên đăng nhập` },
    { name: 'fullName', header: $localize`:@@photobooth.fullName:Họ và tên`, dataAccessor: (row) => row.fullName || '-' },
    { name: 'email', header: 'Email' },
    { name: 'roles', header: $localize`:@@photobooth.role:Vai trò` },
    { name: 'actions', header: '' },
  ];

  ngOnInit(): void {
    this.load();
  }

  search(text: string): void {
    this._search = text?.trim() ?? '';
    this.pageIndex.set(0);
    this.load();
  }

  onPage(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.load();
  }

  openForm(): void {
    this._dialog
      .open(AccountForm, { width: '448px' })
      .afterClosed()
      .pipe(take(1), filter(Boolean))
      .subscribe(() => this.load());
  }

  delete(account: Account): void {
    if (!confirm($localize`:@@photobooth.deleteAccountThisCannotBeUndone:Xóa tài khoản "${account.userName}:userName:"? Thao tác này không hoàn tác được.`)) return;

    this.deletingId.set(account.id);
    this._service
      .delete(account.id, new HttpContext().set(ENABLE_ERROR_ALERT, false))
      .pipe(takeUntilDestroyed(this._destroyRef))
      .subscribe({
        next: () => {
          this.deletingId.set(null);
          this.load();
        },
        error: (error: HttpErrorResponse) => {
          this.deletingId.set(null);
          this.errorMessage.set(this.describeError(error, $localize`:@@photobooth.couldNotDeleteTheAccount:Không xóa được tài khoản.`));
        },
      });
  }

  private load(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this._service
      .list(
        { index: this.pageIndex(), pageSize: this.pageSize(), search: this._search },
        new HttpContext().set(ENABLE_ERROR_ALERT, false)
      )
      .pipe(takeUntilDestroyed(this._destroyRef))
      .subscribe({
        next: (page) => {
          this.dataSource.data = page.data;
          this.totalCount.set(page.totalCount);
          this.loading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.dataSource.data = [];
          this.totalCount.set(0);
          this.loading.set(false);
          // Backend trả 404 khi danh sách rỗng.
          if (error.status !== 404)
            this.errorMessage.set(this.describeError(error, $localize`:@@photobooth.couldNotLoadTheAccountList:Không tải được danh sách tài khoản.`));
        },
      });
  }

  private describeError(error: HttpErrorResponse, fallback: string): string {
    if (error.status === 0) return $localize`:@@photobooth.couldNotConnectToTheServer:Không kết nối được máy chủ.`;
    if (error.status === 403) return $localize`:@@photobooth.youDoNotHavePermissionTo2:Tài khoản của bạn không có quyền quản lý tài khoản (cần vai trò Admin).`;
    return error.error?.message || fallback;
  }
}

function computedUserId(auth: AuthService) {
  return () => auth.user()?.id ?? null;
}
