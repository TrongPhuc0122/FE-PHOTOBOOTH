import { Component, DestroyRef, inject, signal } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MapPipe, SKIP_LOADING } from '@next/d-mat-component';
import { ActivatedRoute } from '@angular/router';
import { filter, map, Observable, Subscription, take } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { HttpContext } from '@angular/common/http';
import { GroupRole } from '../../models/account/account';
import { AccountService } from '../../services/account.service';
import { BreakpointObserver } from '@angular/cdk/layout';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
  DColumn,
  DNotification,
  DNotificationType,
  DTableModule,
} from '@next.client/d-mat-kit';
import {
  LoadingStatus,
  TableSearchBarComponent,
  SpinnerComponent,
} from '@next.client/shared';
import { MatTableDataSource } from '@angular/material/table';
import { DialogForm } from '../../utils/dialog-form';
import { MatDialog } from '@angular/material/dialog';

@Component({
  selector: 'role-table',
  imports: [
    DTableModule,
    MatTooltipModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    ReactiveFormsModule,
    MapPipe,
    MatIconModule,
    TableSearchBarComponent,
    SpinnerComponent,
  ],
  template: `
    <section class="flex flex-wrap-reverse justify-end gap-2 mb-2">
      <table-search-bar
        (queryChanged)="dataSource.filter = $event"
      ></table-search-bar>

      <button
        mat-flat-button
        aria-describedby="Add group roles button"
        (click)="openForm()"
      >
        <mat-icon>add</mat-icon>
        <span class="max-sm:hidden" i18n="@@roles.button.add">Thêm quyền</span>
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

        <div class="flex flex-wrap gap-2" *dCellDef="'users'; let group">
          @let itemCount = this.mediumBreakPoint() ? 5 : 2;
          <!--prettier-ignore-->
          @for (user of group.users; track user; let index = $index) {
          <!--prettier-ignore-->
          @if ($index > itemCount) { } @else {
          <div
            class="chip"
            [matTooltip]="
              $index === itemCount && group.users?.length > itemCount
                ? (group.users | map : 'fullName' : itemCount : ',')
                : ''
            "
          >
            {{
              $index === itemCount
                ? '+' + (group.users?.length - $index).toString()
                : user.fullName
            }}
          </div>
          } }
        </div>

        <div class="flex flex-wrap gap-2 my-2" *dCellDef="'roles'; let group">
          @let itemCount = this.mediumBreakPoint() ? 5 : 2;
          <!--prettier-ignore-->
          @for (user of group.roles; track user; let index = $index) 
          {
          <!--prettier-ignore-->
          @if ($index > itemCount) { } @else { 
          @let isClickable = $index === itemCount && group.roles?.length > itemCount;
          <div
            class="chip"
            [class.cursor-pointer]="isClickable"
            (click)="isClickable ? openForm(group, 'role') : null"
          >
            {{
              $index === itemCount
                ? '+' + (group.roles?.length - $index).toString()
                : user.description
            }}
          </div>
          } }
        </div>

        <div class="flex justify-end" *dCellDef="'actions'; let group">
          <button
            mat-button
            aria-describedby="Edit group roles button"
            (click)="openForm(group)"
          >
            <span i18n="@@button.edit">Chỉnh sửa</span>
          </button>

          <button
            mat-button
            class="error"
            aria-describedby="Remove group roles button"
            (click)="remove(group)"
          >
            <span i18n="@@button.delete">Xóa</span>
          </button>
        </div>
      </d-table>
    </section>
  `,
  styles: [
    `
      :host {
        @apply p-2 !pt-1 sm:p-4;
      }

      .chip {
        @apply relative px-3 py-2 w-fit text-[var(--mat-sys-primary)] font-medium text-nowrap;
        @apply before:absolute before:inset-0 before:rounded-full before:bg-[var(--mat-sys-primary)] before:opacity-[0.08];
      }
    `,
  ],
})
export class RoleTable {
  private _service = inject(AccountService);
  private _route = inject(ActivatedRoute);
  private _notification = inject(DNotification);
  private _destroyRef = inject(DestroyRef);
  private _matDialog = inject(MatDialog);

  mediumBreakPoint = toSignal(
    inject(BreakpointObserver)
      .observe('(min-width: 768px)')
      .pipe(map((e) => e.matches))
  );

  columns = signal<DColumn<GroupRole>[]>([
    { name: 'name', header: $localize`:@@shared.label.role:Vai trò` },
    { name: 'users', header: $localize`:@@shared.label.staff:Nhân viên` },
    { name: 'roles', header: $localize`:@@shared.label.permission:Quyền` },
    { name: 'actions', header: '' },
  ]);

  status = signal<LoadingStatus>('idle');

  dataSource = new MatTableDataSource<GroupRole>([]);

  private _fetchSubscription: Subscription | null = null;

  ngAfterViewInit(): void {
    this.fetchToTable(
      this._route.data.pipe(
        takeUntilDestroyed(this._destroyRef),
        map(({ response }) => response)
      )
    );
  }

  remove(group: GroupRole): void {
    this._notification.notify({
      type: DNotificationType.Warn,
      message: $localize`:@@shared.message.remove:Bạn đang xóa *${group.name}*. Hãy xác nhận bên dưới!`,
      action: {
        callback: () =>
          this._service
            .deleteGroup(group.id)
            .subscribe(() =>
              this.fetchToTable(
                this._service.fetchGroups(
                  new HttpContext().set(SKIP_LOADING, true)
                )
              )
            ),
      },
    });
  }

  openForm(
    source?: GroupRole,
    expandPanel: 'account' | 'role' | null = null
  ): void {
    DialogForm.openRoleForm
      .bind(this._matDialog)(source, expandPanel)
      .afterClosed()
      .pipe(take(1), filter(Boolean))
      .subscribe(() => window.location.reload());
  }

  private fetchToTable(response$: Observable<GroupRole[]>): void {
    this.status.set('loading');

    this._fetchSubscription?.unsubscribe();
    this._fetchSubscription = response$.subscribe({
      next: (response) => {
        this.dataSource.data = response;
        this.status.set('loaded');
      },
      error: () => this.status.set('loaded'),
    });
  }
}
