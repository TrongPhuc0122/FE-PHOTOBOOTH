import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
} from '@angular/core';
import { RouterModule } from '@angular/router';
import { SpinnerComponent } from '@next/d-mat-component';
import { Toolbar } from './layout/toolbar';
import { AuthService } from './services/auth.service';
import { RightSidenavDirective, Sidenav } from '@next.client/shared';
import { RightSidenav } from './layout/right-sidenav';

@Component({
  imports: [
    RouterModule,
    SpinnerComponent,
    Toolbar,
    Sidenav,
    RightSidenav,
    RightSidenavDirective,
  ],
  selector: 'app-root',
  template: `
    <d-spinner></d-spinner>
    @if (isAuthenticated()) {
    <side-nav class="flex-auto overflow-hidden">
      <right-sidenav rightSidenav></right-sidenav>
      <toolbar></toolbar>
      <router-outlet />
    </side-nav>
    } @else {
    <router-outlet />
    }
  `,
  styles: [
    `
      :host {
        @apply absolute inset-0 flex flex-col;
      }

      @media (min-width: 640px) and (max-width: 1280px) {
        :host {
          transform: scale(0.9);
          transform-origin: top left;
          width: calc(100% / 0.9);
          height: calc(100% / 0.9);
        }
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  private readonly _service = inject(AuthService);

  isAuthenticated = computed(() => !!this._service.user());
}
