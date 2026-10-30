import {
  Component,
  computed,
  contentChild,
  inject,
  input,
  output,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { ChannelService } from '../services/channel.service';
import {
  ChannelStatus,
  ChannelStatusTrans,
  Channel,
} from '../models/online-sales/channel';
import { filter, Observable, Subscription, take } from 'rxjs';
import {
  MatPaginator,
  PageEvent,
  MatPaginatorModule,
} from '@angular/material/paginator';
import { PlatformIcon } from './platform-icon';
import { MatIconModule } from '@angular/material/icon';
import { NumericPipe, SKIP_LOADING } from '@next/d-mat-component';
import { CommonModule } from '@angular/common';
import { coerceBooleanProperty } from '@angular/cdk/coercion';
import { ChannelRegister } from './channel-register';
import { HttpContext } from '@angular/common/http';
import {
  AuthorizeDirective,
  LoadingStatus,
  TableSearchBarComponent,
  SpinnerComponent,
  PageResult,
} from '@next.client/shared';
import { Platform } from '../models/online-sales/platform';
import { ParamKey } from '../models/shared/param-key';
import { DColumn, DTableModule } from '@next.client/d-mat-kit';
import { MatTableDataSource } from '@angular/material/table';
import { MatDialog } from '@angular/material/dialog';
import { DialogForm } from '../utils/dialog-form';

@Component({
  selector: 'platform-channel-table',
  imports: [
    DTableModule,
    PlatformIcon,
    MatButtonModule,
    MatIconModule,
    CommonModule,
    NumericPipe,
    AuthorizeDirective,
    TableSearchBarComponent,
    SpinnerComponent,
    MatPaginatorModule,
  ],
  providers: [ChannelService],
  template: `
    @if (displaySearchBar()) {
    <table-search-bar
      class="block !flex-none m-2"
      (search)="fetchBySearchText($event)"
    ></table-search-bar>
    }

    <section
      class="relative flex-1 !bg-[var(--mat-sys-surface)] border-t border-b border-[var(--mat-sys-surface-container-high)]"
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
              <span i18n="@@platform.message.noChannelsFound">
                Chưa có gian hàng được thiết lập
              </span>
              }
            </p>
          </td>
        </tr>

        <!--#region Header Templates-->
        @if (displayButtonAdd()) {
        <button
          *dHeaderCellDef="'action'"
          d-header-cell
          mat-flat-button
          aria-describedby="Add platform shop button"
          (click)="openChannelRegister()"
        >
          <mat-icon>add</mat-icon>
          <span class="hidden sm:inline-block" i18n="@@platform.button.add"
            >Thêm gian hàng</span
          >
        </button>
        }
        <!--#endregion-->

        <!--#region Alt Header Templates-->
        @if (displayTotalValue()) {
        <ng-container dAltHeaderRow="totalValue">
          <span
            *dAltHeaderCellDef="'balance'"
            class="text-[var(--mat-sys-primary)]"
            d-alt-header-cell
            sticky="true"
          >
            {{ totalValue() | numeric }}
          </span>
        </ng-container>
        }
        <!--#endregion-->

        <!--#region Cell Templates-->
        <div
          *dCellDef="'name'; let channel"
          class="grid grid-rows-2 grid-cols-[24px_1fr] gap-x-3 items-center"
        >
          <platform-icon
            [platform]="channel.platform"
            class="row-span-2"
          ></platform-icon>

          <p>{{ channel.name }}</p>

          <p
            [class]="
              [ChannelStatus.Inactive, ChannelStatus.Expired].includes(
                channel.status
              )
                ? 'text-[var(--mat-sys-error)]'
                : 'text-[var(--mat-extended-color-success-color)]'
            "
          >
            {{ ChannelStatusTrans[channel.status] }}
          </p>
        </div>

        <ng-container *dCellDef="'action'; let channel">
          @let template = actionTemplate();
          <!--prettier-ignore-->
          @if (template) {
          <ng-container
            *ngTemplateOutlet="template; context: { $implicit: channel }"
          ></ng-container>
          } @else {
          <div class="flex justify-end flex-wrap gap-2">
            @if (channel.status == ChannelStatus.Expired) {
            <button
              mat-button
              class="text-nowrap"
              aria-describedby="Extend connection button"
              (click)="openChannelRegister(channel.platform)"
              class="error"
              authBy="SettingShop"
            >
              <span i18n="@@platform.button.extend">Gia hạn liên kết</span>
            </button>
            }
            <button
              mat-button
              class="text-nowrap"
              aria-describedby="Update button"
              (click)="openSettingsForm(channel)"
              authBy="SettingShop"
            >
              <span i18n="@@platform.button.setting">Thiết lập</span>
            </button>
          </div>
          }
        </ng-container>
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
        @apply flex flex-col h-full;
      }
    `,
  ],
})
export class PlatformChannelTable {
  platform = input<Platform | undefined, string | Platform | undefined>(
    undefined,
    {
      transform: (v: string | undefined) => {
        if (!v) return undefined;

        const value = Object.values(Platform).find(
          (p) => p.toLowerCase() === v.toLowerCase()
        );
        return value ? (value as Platform) : undefined;
      },
    }
  );

  displaySearchBar = input<boolean, boolean | string>(false, {
    transform: (v: boolean | string) => coerceBooleanProperty(v),
  });

  displayTotalValue = input<boolean, boolean | string>(false, {
    transform: (v: string | boolean) => coerceBooleanProperty(v),
  });

  displayButtonAdd = input<boolean, boolean | string>(true, {
    transform: (v: string | boolean) => coerceBooleanProperty(v),
  });

  submitted = output<void>();

  actionTemplate = contentChild<TemplateRef<any>>('actionTemplate');

  private _service = inject(ChannelService);
  private _matPaginator = viewChild.required(MatPaginator);
  private _matDialog = inject(MatDialog);

  ChannelStatus = ChannelStatus;

  ChannelStatusTrans = ChannelStatusTrans;

  columns = computed<DColumn<Channel>[]>(() => [
    {
      name: 'name',
      header: $localize`:@@shared.label.channel:Kênh bán`,
    },
    {
      name: 'branch.name',
      header: $localize`:@@shared.label.branch:Chi nhánh`,
    },
    ...(this.displayTotalValue()
      ? [
          {
            name: 'balance',
            header: $localize`:@@platform.label.balance:Số dư`,
          },
        ]
      : []),
    {
      name: 'action',
      header: '',
      justify: 'end',
    },
  ]);

  totalValue = signal<number>(0);

  private _totalCount = signal<number>(0);
  get totalCount(): number {
    return this._totalCount();
  }

  status = signal<LoadingStatus>('idle');

  dataSource = new MatTableDataSource<Channel>([]);

  private _fetchSubscription: Subscription | null = null;

  ngOnInit(): void {
    const platform = this.platform();
    if (platform) this._service.setParam(ParamKey.Platform, platform);

    this.fetchTotalValue();
  }

  ngAfterViewInit(): void {
    this.fetchToTable(
      this._service.fetch(new HttpContext().set(SKIP_LOADING, true))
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

  openChannelRegister(platform?: Platform): void {
    this._matDialog.open(ChannelRegister, {
      position: { top: '60px' },
      data: platform,
    });
  }

  openSettingsForm(channel: Channel): void {
    DialogForm.openChannelSettingsForm
      .bind(this._matDialog)(channel)
      .afterClosed()
      .pipe(take(1), filter(Boolean))
      .subscribe((result) => this.updateTableItem(result));
  }

  updateTableItem(channel: Channel): void {
    const channels = this.dataSource.data;

    const index = channels.findIndex((i) => i.id === channel.id);
    if (index < 0) return;

    channels[index] = channel;
  }

  private fetchToTable(pageResult$: Observable<PageResult<Channel>>): void {
    this.status.set('loading');

    this._fetchSubscription?.unsubscribe();
    this._fetchSubscription = pageResult$.subscribe({
      next: (pageResult) => {
        this.dataSource.data = pageResult.data;
        this._matPaginator().length = pageResult.totalCount;
        this._matPaginator().pageIndex = pageResult.index;
        this._matPaginator().pageSize = pageResult.pageSize;

        this._totalCount.set(pageResult.totalCount);
        this.status.set('loaded');
      },
      error: () => this.status.set('loaded'),
    });
  }

  private fetchTotalValue(): void {
    this._service
      .fetchTotalValue(new HttpContext().set(SKIP_LOADING, true))
      .subscribe((response) => this.totalValue.set(response.amount));
  }

  ngOnDestroy(): void {
    this._service.resetParams();
  }
}
