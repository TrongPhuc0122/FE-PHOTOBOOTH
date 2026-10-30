import {
  Component,
  effect,
  HostListener,
  inject,
  LOCALE_ID,
  signal,
} from '@angular/core';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import {
  AuthorizeDirective,
  IOption,
  SidenavService,
} from '@next.client/shared';
import { AuthService } from '../services/auth.service';
import { MatTooltipModule } from '@angular/material/tooltip';
import {
  ActivatedRoute,
  NavigationEnd,
  Router,
  RouterModule,
} from '@angular/router';
import { MatMenuModule } from '@angular/material/menu';
import { PopoverDirective, SelectModule } from '@next/d-mat-component';
import { MatFormFieldModule } from '@angular/material/form-field';
import { SelectOptions } from '../utils/select-options';
import { LocaleService } from '../services/locale.service';
import { environment } from 'apps/NEXT.Retail/src/environments/environment.development';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map, startWith } from 'rxjs';
import { UserProfile } from './user-profile';
import { MatDialog } from '@angular/material/dialog';
import { DialogForm } from '../utils/dialog-form';

@Component({
  selector: 'toolbar',
  imports: [
    MatToolbarModule,
    MatIconModule,
    MatButtonModule,
    MatTooltipModule,
    RouterModule,
    MatMenuModule,
    PopoverDirective,
    AuthorizeDirective,
    SelectModule,
    MatFormFieldModule,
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

      <a
        class="max-sm:hidden text-base cursor-pointer"
        (click)="branchMenuTrigger.openMenu()"
        aria-describedby="Branch name"
      >
        {{ user()?.branch?.name || '' }}
      </a>

      <button
        mat-icon-button
        #branchMenuTrigger="matMenuTrigger"
        [matTooltip]="branchSelectValue?.text"
        [matMenuTriggerFor]="branchMenu"
        (menuOpened)="branchSelectSearch.openPanel()"
      >
        <mat-icon>location_on</mat-icon>
      </button>

      <mat-menu #branchMenu d-popover>
        <mat-form-field>
          <mat-label i18n="@@shared.label.branch">Chi nhánh</mat-label>
          <d-select-search
            #branchSelectSearch
            [options]="selectOptions.branch"
            filterKey="text"
            validatorKey="value"
            [(value)]="branchSelectValue"
            (selectionChange)="setBranch($event)"
          >
            <ng-container *dOption="let option">
              {{ option.text }}

              <button
                authBy="SettingCompany"
                type="button"
                mat-icon-button
                aria-describedby="Edit button"
                class="mat-option-button"
                (click)="$event.stopPropagation(); openBranchForm(option.ref)"
              >
                <mat-icon>edit</mat-icon>
              </button>
            </ng-container>
          </d-select-search>

          <button
            authBy="SettingCompany"
            type="button"
            matSuffix
            mat-icon-button
            aria-describedby="Add button"
            class="mat-form-field-suffix-button"
            (click)="$event.stopPropagation(); openBranchForm()"
          >
            <mat-icon>add</mat-icon>
          </button>
        </mat-form-field>
      </mat-menu>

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
  protected selectOptions = inject(SelectOptions);
  protected localeId = inject(LOCALE_ID);
  private _localeService = inject(LocaleService);
  private _router = inject(Router);
  private _route = inject(ActivatedRoute);
  private _matDialog = inject(MatDialog);

  openBranchForm = DialogForm.openBranchForm.bind(this._matDialog);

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

  branchSelectValue: IOption | null = null;

  constructor() {
    effect(() => {
      const user = this._authService.user();
      if (user && !this.branchSelectValue) {
        if (user.branch) {
          this.branchSelectValue = {
            text: user.branch.name,
            value: user.branch.id,
          };
        }
      }
    });
  }

  @HostListener('window:storage', ['$event'])
  reloadOnBranchChange(event: StorageEvent): void {
    if (
      event.key === 'branch' &&
      JSON.parse(event.newValue || '{}').id !==
        JSON.parse(event.oldValue || '{}').id
    ) {
      window.location.reload();
    }
  }

  setBranch(option: IOption | null): void {
    if (option) {
      this._authService.setBranch(option?.ref);

      //Reduce delay
      window.location.reload();
    }
  }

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
