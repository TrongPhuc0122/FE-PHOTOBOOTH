import { Component, inject, LOCALE_ID, signal } from '@angular/core';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { SidenavService } from '@next.client/shared';
import { AuthService } from '../services/auth.service';
import {
  ActivatedRoute,
  NavigationEnd,
  Router,
  RouterModule,
} from '@angular/router';
import { LocaleService } from '../services/locale.service';
import { environment } from '../../environments/environment.development';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map, startWith } from 'rxjs';
import { UserProfile } from './user-profile';

@Component({
  selector: 'toolbar',
  imports: [
    MatToolbarModule,
    MatIconModule,
    MatButtonModule,
    RouterModule,
    UserProfile,
  ],
  template: `
    <mat-toolbar class="gap-4">
      <button
        aria-describedby="Open sidenav button"
        class="sm:!hidden"
        mat-icon-button
        (click)="openLeftSidenav()"
      >
        <mat-icon>dehaze</mat-icon>
      </button>

      <h4
        class="!font-bold !text-lg sm:!text-2xl text-[var(--mat-sys-primary)] max-sm:max-w-[50%] line-clamp-1 whitespace-normal"
      >
        <a (click)="reloadWindow()" class="cursor-pointer"
          >{{ routeTitle() }}
        </a>
      </h4>

      <span class="flex-1"></span>

      @if (isProduction()) {
      <button class="pr-2" (click)="switchLocale()">
        <div
          class="flags-sprite h-3.5 w-6 bg-[100%_auto] drop-shadow-[1px_1px_1px_rgba(0,0,0,0.54)]"
          [class]="localeId == 'vi' ? 'bg-[0_-3472px]' : 'bg-[0_-3360px]'"
        ></div>
      </button>
      }

      <button
        mat-icon-button
        (click)="openRightSidenav()"
        aria-describedby="Open right sidenav button"
      >
        <mat-icon class="bell">notifications</mat-icon>
      </button>

      <user-profile></user-profile>
    </mat-toolbar>
  `,
  styles: [
    `
      :host {
        @apply sticky top-0 z-[1050];
      }
    `,
  ],
})
export class Toolbar {
  private _sidenavService = inject(SidenavService);
  private _authService = inject(AuthService);
  protected localeId = inject(LOCALE_ID);
  private _localeService = inject(LocaleService);
  private _router = inject(Router);
  private _route = inject(ActivatedRoute);

  readonly routeTitle = toSignal(
    this._router.events.pipe(
      startWith(new NavigationEnd(0, this._router.url, this._router.url)),
      filter((event) => event instanceof NavigationEnd),
      map(() => {
        let route = this._route;
        while (route.firstChild) {
          route = route.firstChild;
        }
        return route.snapshot.data['title'];
      })
    )
  );

  protected readonly isProduction = signal(environment.production);

  protected readonly user = this._authService.user;

  switchLocale(): void {
    const currentPath =
      window.location.pathname + window.location.search + window.location.hash;
    const newLocale = this.localeId === 'vi' ? 'en' : 'vi';
    const currentUri = currentPath.replace(/^\/(vi|en)/, '');

    this._localeService.setLocale(newLocale);

    window.location.href = `/${newLocale}${currentUri}`;
  }

  openLeftSidenav(): void {
    this._sidenavService.openLeftSide();
  }

  openRightSidenav(): void {
    this._sidenavService.openRightSide();
  }

  reloadWindow(): void {
    location.reload();
  }
}
