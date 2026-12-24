import { Component, inject, LOCALE_ID, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import {
  ENABLE_ERROR_ALERT,
  PageResult,
  SidenavService,
} from '@next.client/shared';
import {
  Subject,
  Subscription,
  debounceTime,
  distinctUntilChanged,
  filter,
  map,
  scan,
  startWith,
  switchMap,
  takeUntil,
  takeWhile,
  tap,
  throttleTime,
} from 'rxjs';
import { NotificationService } from '../services/notification.service';
import {
  Notification,
  NotificationPriority,
  VoucherType,
} from '../models/shared/notification';
import { HttpContext } from '@angular/common/http';
import { SKIP_LOADING, MarkdownPipe } from '@next/d-mat-component';
import { ParamKey } from '../models/shared/param-key';
import { enUS, vi } from 'date-fns/locale';
import { formatDistanceStrict } from 'date-fns';
import { RouterModule } from '@angular/router';
import { NgTemplateOutlet } from '@angular/common';
import {
  CdkVirtualScrollViewport,
  ScrollingModule,
} from '@angular/cdk/scrolling';

class DisplayNotif {
  id: number;
  markdown1: string;
  markdown2: string;
  timeDiff: string;
  voucherCode: string;
  routerLink: string;
  indicatorClass: string;

  constructor(notification: Notification, localeId: string) {
    this.id = notification.id;
    this.voucherCode = notification.voucherCode;
    this.routerLink = this.getRouterLink(
      notification.voucherCode,
      notification.type
    );
    this.markdown1 = `**${notification.createdBy}** ${notification.content}`;
    this.markdown2 = $localize`:@@notification.text.voucherAmount:với giá trị {{num:${notification.amount}}}`;
    this.timeDiff = formatDistanceStrict(notification.createdTime, new Date(), {
      locale: localeId === 'vi' ? vi : enUS,
    });
    this.indicatorClass = this.getIndicatorClass(notification.priority);
  }

  private getIndicatorClass(priority: NotificationPriority): string {
    switch (priority) {
      case NotificationPriority.High:
        return 'bg-[var(--mat-sys-error)] dark:bg-[var(--mat-sys-error-container)]';
      case NotificationPriority.Medium:
        return 'bg-[var(--mat-extended-color-warn-color-container)]';
      case NotificationPriority.Low:
        return 'bg-[var(--mat-extended-color-success-color-container)]';
    }
  }

  private getRouterLink(code: string, type: VoucherType): string {
    switch (type) {
      case VoucherType.Import:
        return `/transaction/product-import/${code}`;
      case VoucherType.ImportReturn:
        return `/transaction/product-import/${code}`;
      case VoucherType.Invoice:
        return `/transaction/invoice/${code}`;
      case VoucherType.InvoiceReturn:
        return `/transaction/invoice/${code}`;
      case VoucherType.Payment:
        return `/transaction/finance/payment/${code}`;
      case VoucherType.Receipt:
        return `/transaction/finance/receipt/${code}`;
    }
  }
}

@Component({
  selector: 'right-sidenav',
  imports: [
    MatButtonModule,
    MatIconModule,
    MatTabsModule,
    MarkdownPipe,
    RouterModule,
    NgTemplateOutlet,
    ScrollingModule,
  ],
  template: `
    <section class="flex justify-between items-center mx-4 mt-4">
      <h3
        class="text-xl font-medium text-[var(--mat-sys-primary)]"
        i18n="@@notification.label"
      >
        Hoạt động
      </h3>

      <button
        mat-icon-button
        aria-describedby="Close sidenav button"
        (click)="close()"
      >
        <mat-icon class="text-xl/6">close</mat-icon>
      </button>
    </section>

    <mat-tab-group
      (selectedIndexChange)="
        selectedTabIndex.set($event);
        fetchByPriorityChange(notificationPriorityMap[$event])
      "
    >
      <mat-tab>
        <ng-template matTabLabel>
          <mat-icon class="text-[var(--mat-sys-primary-container)]"
            >radio_button_off</mat-icon
          >
        </ng-template>
      </mat-tab>
      <mat-tab>
        <ng-template matTabLabel>
          <mat-icon
            class="text-[var(--mat-sys-error)] dark:text-[var(--mat-sys-error-container)]"
            >error</mat-icon
          >
        </ng-template>
      </mat-tab>
      <mat-tab>
        <ng-template matTabLabel>
          <mat-icon
            class="text-[var(--mat-extended-color-warn-color-container)]"
            >warning</mat-icon
          >
        </ng-template></mat-tab
      >
      <mat-tab>
        <ng-template matTabLabel>
          <mat-icon
            class="text-[var(--mat-extended-color-success-color-container)]"
            >info</mat-icon
          >
        </ng-template>
      </mat-tab>
    </mat-tab-group>

    <section class="flex-1 flex flex-col" #sectionNotifications>
      @if (status() === 'error') {
      <p i18n="@@photobooth.couldNotLoadNotifications" class="text-[var(--mat-sys-error)] text-center mt-10">Lỗi khi truy xuất dữ liệu thông báo</p>
      }
      <!--prettier-ignore-->
      @else if (status() === 'loaded' && !notifications().length) {
      <div
        class="text-[var(--mat-sys-outline)] flex flex-col gap-3 items-center justify-center mt-10"
      >
        <img src="images/empty.png" class="max-w-11" />
        <p i18n="@@photobooth.noNewNotifications">Không có thông báo mới</p>
      </div>
      }
      <!--prettier-ignore-->
      <cdk-virtual-scroll-viewport
        itemSize="112"
        minBufferPx="1120"
        maxBufferPx="1120"
        class="flex-1"
      >
        <div
          *cdkVirtualFor="let notification of notifications()"
          class="relative leading-7 text-sm min-h-28 mx-3 pl-4 pr-14 pt-2 pb-3 rounded-xl hover:bg-[var(--mat-sys-surface-container-low)] transition"
        >
          <p class="*:me-1 line-clamp-3">
            <span [innerHTML]="notification.markdown1 | markdown"></span>

            <a
              class="text-[var(--mat-sys-primary)]"
              [routerLink]="notification.routerLink"
              >{{ notification.voucherCode }}</a
            >

            <span [innerHTML]="notification.markdown2 | markdown"></span>
          </p>
          <p class="italic text-sm text-[var(--mat-sys-outline)]">
            {{ notification.timeDiff }}
          </p>

          <div
            class="absolute top-1/2 -translate-y-1/2 right-4 w-3 h-3 rounded-full"
            [class]="notification.indicatorClass"
          ></div>
        </div>
        <!--prettier-ignore-->
        @if (status() === 'loading') {
        @for (placeholder of notifications().length ? [1] : [1, 2, 3, 4, 5, 6, 7, 8]; track $index) {
        <ng-container *ngTemplateOutlet="placeholderTemplate"></ng-container>
        } }
      </cdk-virtual-scroll-viewport>
    </section>

    <ng-template #placeholderTemplate>
      <div class="animate-pulse flex space-x-4 px-4 mt-4 mb-8">
        <div
          class="rounded-full bg-[var(--mat-sys-surface-dim)] h-10 w-10"
        ></div>
        <div class="flex-1 space-y-6 py-1">
          <div class="h-2 bg-[var(--mat-sys-surface-dim)] rounded"></div>
          <div class="space-y-3">
            <div class="grid grid-cols-3 gap-4">
              <div
                class="h-2 bg-[var(--mat-sys-surface-dim)] rounded col-span-2"
              ></div>
              <div
                class="h-2 bg-[var(--mat-sys-surface-dim)] rounded col-span-1"
              ></div>
            </div>
            <div class="h-2 bg-[var(--mat-sys-surface-dim)] rounded"></div>
          </div>
        </div>
      </div>
    </ng-template>
  `,
  styles: [
    `
      :host {
        @apply h-full max-sm:max-w-96 flex flex-col gap-2 border-l border-[var(--mat-sys-surface-container-high)];

        --mdc-icon-button-state-layer-size: 32px;
      }
    `,
  ],
})
export class RightSidenav {
  private readonly _sidenavService = inject(SidenavService);
  private readonly _notificationService = inject(NotificationService);
  private readonly _cdkVirtualViewPort = viewChild.required(
    CdkVirtualScrollViewport
  );
  private readonly _localeId = inject(LOCALE_ID);

  notificationPriorityMap = [
    null,
    NotificationPriority.High,
    NotificationPriority.Medium,
    NotificationPriority.Low,
  ];

  selectedTabIndex = signal<number>(0);

  private readonly _destroy$ = new Subject<void>();
  private readonly _nextPageSubject = new Subject<void>();
  private readonly _nextPage$ = this._nextPageSubject
    .asObservable()
    .pipe(takeUntilDestroyed(), throttleTime(100));
  private _currentFetchSubscription: Subscription | null = null;

  protected notifications = signal<DisplayNotif[]>([]);

  protected status = signal<'idle' | 'loading' | 'loaded' | 'error'>('idle');

  constructor() {
    this.registerFetchOnOpen();
  }

  ngAfterViewInit(): void {
    this.registerViewPortScrollListener();
  }

  fetchByPriorityChange(priority: NotificationPriority | null): void {
    this.notifications.set([]);

    if (priority) {
      this._notificationService.setParam(
        ParamKey.NotificationPriority,
        priority
      );
    } else this._notificationService.clearParams(ParamKey.NotificationPriority);

    this.fetchData();
  }

  fetchData(): void {
    this._currentFetchSubscription?.unsubscribe();
    this._currentFetchSubscription = null;

    let currentPage = 0;

    const pipeline$ = this._nextPage$.pipe(
      startWith(currentPage),
      map(() => currentPage),
      distinctUntilChanged(),
      tap(() => this.status.set('loading')),
      switchMap((pageIndex) => {
        this._notificationService.setParam(ParamKey.PageIndex, pageIndex);
        return this._notificationService.fetch(
          new HttpContext()
            .set(SKIP_LOADING, true)
            .set(ENABLE_ERROR_ALERT, false)
        );
      }),
      tap(() => {
        this.status.set('loaded');
        currentPage++;
      }),
      takeWhile((pageResult) => pageResult.data.length > 0, true),
      scan(
        (
          notifications: Notification[],
          pageResult: PageResult<Notification>
        ) => notifications.concat(pageResult.data),
        []
      )
    );

    const sub = pipeline$.subscribe({
      next: (notifications) => {
        this.notifications.set(
          notifications.map((n) => new DisplayNotif(n, this._localeId))
        );
      },
      error: () => this.status.set('error'),
    });

    this._currentFetchSubscription = sub;
  }

  close(): void {
    this._sidenavService.closeRightSide();
  }

  private registerViewPortScrollListener(): void {
    this._cdkVirtualViewPort()
      .elementScrolled()
      .pipe(takeUntil(this._destroy$), throttleTime(100))
      .subscribe(() => {
        const viewportEl =
          this._cdkVirtualViewPort().getElementRef().nativeElement;
        const scrollTop = viewportEl.scrollTop;
        const scrollHeight = viewportEl.scrollHeight;
        const clientHeight = viewportEl.clientHeight;

        const scrolledRatio = (scrollTop + clientHeight) / scrollHeight;

        if (scrolledRatio >= 0.9) {
          this._nextPageSubject.next();
        }
      });
  }

  private registerFetchOnOpen(): void {
    toObservable(this._sidenavService.isRightSideOpened)
      .pipe(filter(Boolean), distinctUntilChanged())
      .pipe(debounceTime(0))
      .subscribe(() => this.fetchData());
  }

  ngOnDestroy(): void {
    this._destroy$.next();
    this._destroy$.complete();
  }
}
