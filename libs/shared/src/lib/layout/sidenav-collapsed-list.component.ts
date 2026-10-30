import {
  ChangeDetectionStrategy,
  Component,
  inject,
  output,
} from '@angular/core';
import { NAV_ITEMS } from '../tokens';
import { MatListModule } from '@angular/material/list';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { SidenavService } from '../services/sidenav.service';
import { RouterModule } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltip } from '@angular/material/tooltip';
import { MatMenuModule, MatMenuTrigger } from '@angular/material/menu';
import { ThemeState } from '../utils/theme-state';
import { AuthorizeDirective } from '../directives/authorize.directive';

@Component({
  selector: 'sidenav-collapsed-list',
  imports: [
    MatListModule,
    MatSlideToggleModule,
    RouterModule,
    MatIconModule,
    MatTooltip,
    MatMenuModule,
    MatMenuModule,
    AuthorizeDirective,
  ],
  template: `
    <section class="flex-1 overflow-auto">
      <section class="border-b border-[var(--mat-sys-surface-container-high)]">
        <mat-nav-list role="navigation">
          @for(nav of shortcuts(); track nav.label) {
          <a
            [authBy]="nav.authOptions?.permissions"
            [requiredEvery]="nav.authOptions?.isRequiredAll"
            mat-list-item
            [routerLink]="nav.routerLink"
            routerLinkActive="active"
            class="!px-2"
            [matTooltip]="nav.label"
            matTooltipPosition="right"
          >
            <mat-icon matListItemIcon class="ms-2" [class]="nav.classList">
              {{ nav.icon }}
            </mat-icon>
          </a>
          }
        </mat-nav-list>
      </section>

      <section>
        <mat-nav-list role="navigation">
          @for(navGroup of navItems; track navGroup.label) {
          <!--prettier-ignore-->
          @let isChildrenAvailable = !!navGroup.children?.length;
          <a
            mat-list-item
            [routerLink]="navGroup.routerLink"
            routerLinkActive="active"
            class="relative group !px-2 z-[1050]"
            [authBy]="navGroup.authOptions?.permissions"
            [requiredEvery]="navGroup.authOptions?.isRequiredAll"
            (click)="_openMenuOnMouseEnterOrClick(menuTrigger)"
            (mouseenter)="_openMenuOnMouseEnterOrClick(menuTrigger)"
            (mouseleave)="_closeMenuOnMouseLeave(menuTrigger)"
          >
            <mat-icon
              matListItemIcon
              class="ms-2 group-hover:-rotate-12 transition"
              [class]="navGroup.classList"
            >
              {{ navGroup.icon }}
            </mat-icon>

            @if (isChildrenAvailable) {
            <mat-icon
              class="absolute top-2 right-6 group-hover:translate-x-4 opacity-0 group-hover:opacity-100 transition"
              >arrow_right</mat-icon
            >
            }

            <span
              class="absolute top-0 right-0"
              #menuTrigger="matMenuTrigger"
              [matMenuTriggerFor]="isChildrenAvailable ? menuNavItems : null"
            ></span>

            <mat-menu #menuNavItems="matMenu" hasBackdrop="false">
              <div
                (mouseenter)="_setMenuEnterFlag()"
                (mouseleave)="_setMenuLeaveFlag()"
              >
                @for (nav of navGroup.children || []; track nav.label) {
                <a
                  #firstMenuItem
                  mat-menu-item
                  [routerLink]="nav.routerLink"
                  routerLinkActive="active"
                  [authBy]="nav.authOptions?.permissions"
                >
                  <mat-icon>{{ nav.icon }}</mat-icon>
                  <span>{{ nav.label }}</span>
                </a>
                }
              </div>
            </mat-menu>
          </a>
          }
        </mat-nav-list>
      </section>

      <section>
        <mat-action-list>
          <button mat-list-item (click)="expand.emit()" class="!px-2">
            <span matListItemIcon><mat-icon>chevron_right</mat-icon></span>
          </button>
        </mat-action-list>
      </section>
    </section>

    <mat-action-list class="!py-0">
      <button mat-list-item (click)="themeState.toggle()" class="!px-2">
        <mat-icon matListItemIcon>
          @if (themeState.darkMode()) { dark_mode } @else { light_mode }
        </mat-icon>
      </button>
    </mat-action-list>
  `,
  styles: [
    `
      :host {
        @apply relative flex flex-col;
        --mdc-list-list-item-one-line-container-height: 40px;
      }

      .active {
        @apply relative before:absolute before:inset-0 before:rounded-full before:!bg-[var(--mat-sys-primary)] before:opacity-10;
        --mdc-list-list-item-leading-icon-color: var(--mat-sys-primary);
        --mdc-list-list-item-hover-leading-icon-color: var(--mat-sys-primary);
        --mat-menu-item-icon-color: var(--mat-sys-primary);
        --mat-menu-item-label-text-color: var(--mat-sys-primary);
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SidenavCollapsedListComponent {
  expand = output<void>();

  private readonly _service = inject(SidenavService);
  themeState = inject(ThemeState);
  navItems = inject(NAV_ITEMS);

  protected readonly shortcuts = this._service.shortcuts;

  private _enteredButton = false;
  private _isMatMenuOpen = false;
  private _prevButtonTrigger: MatMenuTrigger | null = null;

  protected _openMenuOnMouseEnterOrClick(trigger: MatMenuTrigger) {
    if (this._prevButtonTrigger && this._prevButtonTrigger !== trigger) {
      this._prevButtonTrigger.closeMenu();
    }

    this._prevButtonTrigger = trigger;
    this._enteredButton = true;
    trigger.openMenu();
  }

  protected _closeMenuOnMouseLeave(trigger: MatMenuTrigger) {
    this._enteredButton = false;
    setTimeout(() => !this._isMatMenuOpen && trigger.closeMenu(), 100);
  }

  protected _setMenuEnterFlag() {
    this._isMatMenuOpen = true;
  }

  protected _setMenuLeaveFlag() {
    setTimeout(() => {
      this._isMatMenuOpen = false;

      if (!this._enteredButton) this._prevButtonTrigger?.closeMenu();
    }, 80);
  }
}
