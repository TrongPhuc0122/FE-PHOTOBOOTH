import {
  ChangeDetectionStrategy,
  Component,
  inject,
  output,
  signal,
} from '@angular/core';
import { MatListModule } from '@angular/material/list';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { ThemeState } from '../utils/theme-state';
import { NAV_ITEMS } from '../tokens';
import { MatIconModule } from '@angular/material/icon';
import { UpperCasePipe } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatExpansionModule } from '@angular/material/expansion';
import { NavItem, NavShortcut } from '../models/nav-item';
import { MatButtonModule } from '@angular/material/button';
import { MatTooltip } from '@angular/material/tooltip';
import {
  CdkDrag,
  CdkDragDrop,
  CdkDragHandle,
  CdkDragPlaceholder,
  CdkDropList,
  moveItemInArray,
} from '@angular/cdk/drag-drop';
import { SidenavService } from '../services/sidenav.service';
import { AuthorizeDirective } from '../directives/authorize.directive';

@Component({
  selector: 'sidenav-expanded-list',
  imports: [
    MatListModule,
    MatSlideToggleModule,
    MatIconModule,
    UpperCasePipe,
    RouterModule,
    MatExpansionModule,
    MatButtonModule,
    MatTooltip,
    CdkDrag,
    CdkDragHandle,
    CdkDropList,
    CdkDragPlaceholder,
    AuthorizeDirective,
  ],
  template: `
    <div class="flex-1 overflow-auto px-2 scrollbar-none">
      @if (shortcuts().length) {
      <section class="mt-2 mb-4">
        <label
          class="ms-6 text-xs text-[var(--mat-sys-outline)]"
          i18n="@@shared.label.shortcuts"
          >Lối tắt</label
        >
        <mat-nav-list
          class="!py-0 !mt-2"
          role="navigation"
          cdkDropList
          cdkDropListOrientation="vertical"
          (cdkDropListDropped)="moveShortcutPosition($event)"
        >
          @for(nav of shortcuts(); track nav.label) {
          <div
            class="relative group"
            cdkDrag
            cdkDragLockAxis="y"
            [cdkDragPreviewClass]="[
              '!rounded-3xl',
              'bg-[var(--mat-sys-surface)]',
              'border',
              'border-[var(--mat-sys-surface-container-high)]'
            ]"
            (cdkDragStarted)="isDragging.set(true)"
            (cdkDragEnded)="isDragging.set(false)"
            [authBy]="nav.authOptions?.permissions"
            [requiredEvery]="nav.authOptions?.isRequiredAll"
          >
            <div *cdkDragPlaceholder class="h-12"></div>
            <mat-icon
              class="absolute left-2 top-2 z-10 text-base cursor-grab invisible group-hover:visible"
              cdkDragHandle
              >drag_indicator
            </mat-icon>
            <a
              mat-list-item
              [routerLink]="nav.routerLink"
              routerLinkActive="active"
              class="group nav-shortcut-button"
              [class.nav-shortcut-disabled-hover-button]="isDragging()"
            >
              <mat-icon matListItemIcon class="ms-2" [class]="nav.classList">
                {{ nav.icon }}
              </mat-icon>

              <span matListItemTitle class="!font-medium">
                {{ nav.label }}
              </span>

              @if (nav.isRemovable) {
              <button
                mat-icon-button
                matListItemMeta
                aria-describedby="Remove shortcut button"
                class="nav-icon-button invisible "
                [class]="isDragging() ? '' : 'group-hover:visible'"
                i18n-matTooltip="@@button.label.hideShortcut"
                matTooltip="Ẩn lối tắt"
                matTooltipPosition="right"
                (click)="
                  $event.preventDefault();
                  $event.stopPropagation();
                  removeShortcut(nav)
                "
              >
                <mat-icon>visibility</mat-icon>
              </button>
              }
            </a>
          </div>
          }
        </mat-nav-list>
      </section>
      }

      <section>
        <label
          class="ms-6 text-xs text-[var(--mat-sys-outline)]"
          i18n="@@shared.label.navigation"
          >Điều hướng</label
        >
        <mat-accordion>
          @for (navGroup of navItems; track navGroup.label) {
          <!--prettier-ignore-->
          @let isChildrenAvailable = navGroup.children?.length;
          @let bodyPaddingClass = ['*:*:last:*:!p-0', isChildrenAvailable ? '*:*:last:*:!pb-2' : ''].join(' ');

          <mat-expansion-panel
            [class]="
              ['!shadow-none !my-0 first:!mt-2', bodyPaddingClass].join(' ')
            "
            [hideToggle]="!isChildrenAvailable"
            [routerLink]="navGroup.routerLink"
            [authBy]="navGroup.authOptions?.permissions"
            [requiredEvery]="navGroup.authOptions?.isRequiredAll"
          >
            <mat-expansion-panel-header>
              <mat-panel-title>
                {{ navGroup.label | uppercase }}
              </mat-panel-title>
            </mat-expansion-panel-header>

            <mat-nav-list class="!py-0" role="navigation">
              @for(nav of navGroup.children; track nav.label) {
              <a
                mat-list-item
                [routerLink]="nav.routerLink"
                routerLinkActive="active"
                class="group"
                [authBy]="nav.authOptions?.permissions"
                [requiredEvery]="nav.authOptions?.isRequiredAll"
              >
                <mat-icon matListItemIcon [class]="nav.classList">
                  {{ nav.icon }}
                </mat-icon>

                <span matListItemTitle class="!font-medium">
                  {{ nav.label }}
                </span>

                <button
                  mat-icon-button
                  matListItemMeta
                  aria-describedby="Add shortcut button"
                  class="nav-icon-button invisible group-hover:visible"
                  type="button"
                  (click)="
                    $event.preventDefault();
                    $event.stopPropagation();
                    addNavItemToShortcuts(nav)
                  "
                >
                  <mat-icon class="rotate-45">push_pin</mat-icon>
                </button>
              </a>
              }
            </mat-nav-list>
          </mat-expansion-panel>
          }
        </mat-accordion>
      </section>
    </div>

    <section>
      <mat-action-list class="!py-0">
        <button mat-list-item (click)="themeState.toggle()">
          <mat-icon matListItemIcon>
            @if (themeState.darkMode()) { dark_mode } @else { light_mode }
          </mat-icon>

          <span matListItemTitle>
            @if (themeState.darkMode()) {
            <span i18n="@@button.label.darkMode">Chế độ tối</span>
            } @else {
            <span i18n="@@button.label.lightMode">Chế độ sáng</span>
            }
          </span>

          <mat-slide-toggle
            matListItemMeta
            class="scale-75"
            [checked]="themeState.darkMode()"
          >
          </mat-slide-toggle>
        </button>
        <button mat-list-item (click)="collapse.emit()">
          <span matListItemMeta><mat-icon>chevron_left</mat-icon></span>
        </button>
      </mat-action-list>
    </section>
  `,
  styles: [
    `
      :host {
        @apply relative flex flex-col;
        --mat-expansion-header-expanded-state-height: 40px;
        --mat-expansion-header-collapsed-state-height: 40px;
        --mat-expansion-header-text-size: 14px;
        --mdc-list-list-item-one-line-container-height: 40px;
        --mdc-list-list-item-label-text-size: 14px;
      }

      .active {
        @apply relative before:absolute before:inset-0 before:rounded-full before:!bg-[var(--mat-sys-primary)] before:opacity-10;
        --mdc-list-list-item-label-text-color: var(--mat-sys-primary);
        --mdc-list-list-item-leading-icon-color: var(--mat-sys-primary);
        --mdc-list-list-item-focus-label-text-color: var(--mat-sys-primary);
        --mdc-list-list-item-focus-state-layer-color: var(--mat-sys-primary);
        --mdc-list-list-item-hover-state-layer-color: transparent;
        --mdc-list-list-item-hover-leading-icon-color: var(--mat-sys-primary);
        --mdc-list-list-item-hover-label-text-color: var(--mat-sys-primary);
      }

      .nav-shortcut-button {
        --mat-list-list-item-leading-icon-start-space: 24px;

        &.nav-shortcut-disabled-hover-button {
          --mdc-list-list-item-hover-state-layer-color: transparent;
        }
      }

      .nav-icon-button {
        @apply flex items-center;

        mat-icon {
          @apply text-base;
        }

        --mdc-icon-button-state-layer-size: 32px;
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SidenavExpandedListComponent {
  collapse = output<void>();

  private readonly _service = inject(SidenavService);
  navItems = inject(NAV_ITEMS);
  themeState = inject(ThemeState);

  protected readonly shortcuts = this._service.shortcuts;

  protected readonly isDragging = signal<boolean>(false);

  addNavItemToShortcuts(item: NavItem): void {
    this._service.addNavItemToShortcuts(item);
  }

  removeShortcut(shortcut: NavShortcut): void {
    this._service.removeShortcut(shortcut);
  }

  moveShortcutPosition(
    event: CdkDragDrop<{ title: string; poster: string }[]>
  ) {
    moveItemInArray(this.shortcuts(), event.previousIndex, event.currentIndex);
    this._service.setShortcutsToStorage(this.shortcuts());
  }
}
