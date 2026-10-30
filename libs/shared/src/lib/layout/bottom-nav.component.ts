import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterModule } from '@angular/router';
import { AuthorizeDirective, NAV_SHORTCUT_ITEMS } from '@next.client/shared';
import { SidenavService } from '../services/sidenav.service';

@Component({
  selector: 'bottom-nav',
  imports: [MatIconModule, MatButtonModule, RouterModule, AuthorizeDirective],
  template: `
    <nav class="flex justify-around mb-2 mt-4">
      @for (shortcut of defaultShortCuts; track shortcut.label) {
      <a
        aria-describedby="Navigation button"
        routerLinkActive="active"
        #rla="routerLinkActive"
        class="group"
        [class]="
          rla.isActive
            ? 'text-[var(--mat-sys-on-surface)]'
            : 'text-[var(--mat-sys-on-surface-variant)] hover:text-[var(--mat-sys-on-surface)]'
        "
        [routerLink]="shortcut.routerLink"
        [authBy]="shortcut.authOptions?.permissions"
        [requiredEvery]="shortcut.authOptions?.isRequiredAll"
      >
        <mat-icon
          class="group-hover:scale-[1.1] before:scale-x-0"
          [class]="
            rla.isActive
              ? 'before:bg-[var(--mat-sys-secondary-container)] before:scale-x-100'
              : 'before:group-hover:bg-[var(--mat-sys-surface-container-high)]'
          "
          >{{ shortcut.icon }}</mat-icon
        >
        <label>
          {{ shortcut.label }}
        </label>
      </a>
      }
    </nav>
  `,
  styles: [
    `
      :host {
        @apply fixed bottom-0 left-0 w-full shadow-inner bg-[var(--mat-sys-surface)] z-[1050];
      }

      button,
      a {
        @apply flex flex-col justify-center items-center gap-2 w-20 p-0.5;
      }

      mat-icon {
        @apply relative !overflow-visible transition
        before:absolute before:-inset-1 before:-left-4 before:-right-4 before:rounded-3xl before:z-[-1] before:transition;
      }

      label {
        @apply text-nowrap text-xs font-medium transition;
      }
    `,
  ],
})
export class BottomNavComponent {
  private readonly _sidenavService = inject(SidenavService);
  protected readonly defaultShortCuts =
    inject(NAV_SHORTCUT_ITEMS, { optional: true }) || [];

  openSidenav(): void {
    this._sidenavService.openLeftSide();
  }
}
