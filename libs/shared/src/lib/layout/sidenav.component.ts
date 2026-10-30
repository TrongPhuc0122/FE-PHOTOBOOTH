import { BreakpointObserver } from '@angular/cdk/layout';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  effect,
  HostListener,
  inject,
  output,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatSidenavContent, MatSidenavModule } from '@angular/material/sidenav';
import { MatListModule } from '@angular/material/list';
import { map } from 'rxjs';
import { SidenavCollapsedListComponent } from './sidenav-collapsed-list.component';
import { SidenavExpandedListComponent } from './sidenav-expanded-list.component';
import { RouterModule } from '@angular/router';
import { RightSidenavDirective } from '../directives/right-sidenav.directive';
import { SidenavService } from '../services/sidenav.service';
import { BottomNavComponent } from './bottom-nav.component';
import { ThemeState } from '../utils/theme-state';

@Component({
  selector: 'side-nav',
  imports: [
    MatSidenavModule,
    MatListModule,
    SidenavCollapsedListComponent,
    SidenavExpandedListComponent,
    RouterModule,
    BottomNavComponent,
  ],
  template: `
    <mat-sidenav-container autosize class="h-full">
      <mat-sidenav
        [mode]="isMobile() ? 'over' : 'side'"
        [fixedInViewport]="isMobile()"
        class="!w-fit sm:!rounded-r-none"
        [opened]="isLeftSideOpened()"
        (openedChange)="
          isLeftSideOpened() !== $event &&
            ($event ? openLeftSide() : closeLeftSide())
        "
      >
        <div
          class="h-full flex flex-col last:*:flex-1
          divide-y divide-[var(--mat-sys-surface-container-high)] border border-[var(--mat-sys-surface-container-high)]"
        >
          @let isCollapsedMode = !isMobile() && isCollapsed();

          <h2>
            <a
              routerLink="/dashboard"
              class="flex items-center overflow-hidden h-14 sm:h-16 focus-within:outline-none"
              [class]="isCollapsedMode ? 'ms-5' : 'ms-8'"
            >
              @let textColor = themeState.darkMode() ? 'white' : 'black';
              <!--prettier-ignore-->
              <svg [class]="isCollapsedMode ? 'slide-ltr' : 'slide-rtl'" height="24" [attr.viewBox]="isCollapsedMode ? '165 0 68 58' : '0 0 328 58'" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M83.125 57.3125H72.875L19.9375 21.125V57.0625H5.0625V0.125H15.4375L68.3125 35.4375V0.125H83.125V57.3125ZM324 14.9375H292.375V57.0625H277.562V14.9375H245.938V0H324V14.9375Z" [attr.fill]="textColor"/>
                <path d="M94.2339 0.0625H154.742V12.0625H94.2339V0.0625Z" [attr.fill]="textColor"/>
                <path d="M94.2339 45.0625H154.742V57.0625H94.2339V45.0625Z" [attr.fill]="textColor"/>
                <path d="M94.2339 22.0625H154.742V34.0625H94.2339V22.0625Z" [attr.fill]="textColor"/>
                <path d="M178.917 0.0616227L205.671 28.528L205.655 28.5435L205.671 28.5591L178.881 57.0622L170.38 57.0625L165.118 52.0363L187.198 28.5433L165.055 4.98315L170.206 0.0624882L178.917 0.0616227Z" fill="#0150ED"/>
                <path d="M219.127 0.0616074L204.796 15.3099L213.803 25.0089L232.989 4.98314L227.838 0.0624729L219.127 0.0616074Z" fill="#0150ED"/>
                <path d="M204.465 41.4251L219.163 57.0621L227.664 57.0625L232.926 52.0363L213.654 31.5824L204.465 41.4251Z" fill="#0150ED"/>
              </svg>
            </a>
          </h2>

          @if (isCollapsedMode) {
          <sidenav-collapsed-list (expand)="expand()"></sidenav-collapsed-list>
          } @else {
          <sidenav-expanded-list
            class="overflow-auto"
            (collapse)="isMobile() ? closeLeftSide() : collapse()"
          ></sidenav-expanded-list>
          }
        </div>
      </mat-sidenav>

      @if (isRightSidenavImplemented()) {
      <mat-sidenav
        position="end"
        [mode]="!largeBreakpoint() ? 'over' : 'side'"
        [fixedInViewport]="isMobile()"
        class="!w-fit sm:!rounded-r-none"
        [opened]="isRightSideOpened()"
        (openedChange)="
          isRightSideOpened() !== $event &&
            ($event ? openRightSide() : closeRightSide())
        "
      >
        <ng-content select="[rightSidenav]"></ng-content>
      </mat-sidenav>
      }

      <mat-sidenav-content
        class="max-sm:pb-[76px] !flex flex-col [&:nth-child(3)]:*:flex-1"
      >
        <ng-content></ng-content>
        @if (isMobile()) {
        <bottom-nav></bottom-nav>
        }
      </mat-sidenav-content>
    </mat-sidenav-container>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [
    `
      .slide-rtl {
        animation: slideRightToLeft 0.4s cubic-bezier(0.4, 0, 0.2, 1);
      }

      .slide-ltr {
        animation: slideLeftToRight 0.4s cubic-bezier(0.4, 0, 0.2, 1);
      }

      @keyframes slideRightToLeft {
        0% {
          transform: translateX(-100%);
        }
        100% {
          transform: translateX(0);
        }
      }

      @keyframes slideLeftToRight {
        0% {
          transform: translateX(100%);
        }
        100% {
          transform: translateX(0);
        }
      }
    `,
  ],
})
export class Sidenav {
  collapsed = output<boolean>();

  rightSidenav = contentChild(RightSidenavDirective);
  private readonly _service = inject(SidenavService);
  protected readonly themeState = inject(ThemeState);
  private readonly _matSidenavContent = viewChild.required(MatSidenavContent);

  smallBreakpoint = toSignal(
    inject(BreakpointObserver)
      .observe('(min-width: 640px)')
      .pipe(map((e) => e.matches)),
    { initialValue: false }
  );

  largeBreakpoint = toSignal(
    inject(BreakpointObserver)
      .observe('(min-width: 1028px)')
      .pipe(map((e) => e.matches)),
    { initialValue: false }
  );

  isMobile = computed(() => !this.smallBreakpoint());

  isCollapsed = this._service.isCollapsed;

  isLeftSideOpened = this._service.isLeftSideOpened;

  isRightSidenavImplemented = computed(() => !!this.rightSidenav());

  isRightSideOpened = this._service.isRightSideOpened;

  constructor() {
    effect(() => this.collapsed.emit(this.isCollapsed()));

    effect(() => {
      if (this.isMobile()) {
        this.closeLeftSide();
        this.expand();
      } else {
        this.openLeftSide();
      }
    });
  }

  ngOnInit(): void {
    this.themeState.setTheme();
  }

  ngAfterViewInit(): void {
    this._service.setSidenavContent(this._matSidenavContent());
  }

  @HostListener('window:storage', ['$event'])
  setThemeOnStorageValueChange(event: StorageEvent): void {
    if (event.key === 'dark-mode' && event.newValue !== event.oldValue) {
      const isDarkMode = event.newValue === 'true';
      this.themeState.darkMode() != isDarkMode && this.themeState.toggle();
    }
  }

  collapse() {
    this._service.collapse();
  }

  expand() {
    this._service.expand();
  }

  closeLeftSide() {
    this._service.closeLeftSide();
  }

  openLeftSide() {
    this._service.openLeftSide();
  }

  closeRightSide() {
    this._service.closeRightSide();
  }

  openRightSide() {
    this._service.openRightSide();
  }
}
