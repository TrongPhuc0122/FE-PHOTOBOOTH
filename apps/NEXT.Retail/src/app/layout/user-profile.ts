import { Component, inject } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatTooltip } from '@angular/material/tooltip';
import { MatMenuModule } from '@angular/material/menu';
import { DialogForm } from '../utils/dialog-form';
import { MatDialog } from '@angular/material/dialog';

@Component({
  selector: 'user-profile',
  imports: [
    MatIconModule,
    MatButtonModule,
    MatTooltip,
    MatMenuModule,
  ],
  template: `
    @let displayName = user()?.fullName || user()?.username;
    <button
      mat-icon-button
      class="before:absolute before:inset-0 before:rounded-full before:bg-[var(--mat-sys-primary)] before:opacity-10"
      [matTooltip]="displayName"
      [matMenuTriggerFor]="menuUserOptions"
      [matMenuTriggerRestoreFocus]="false"
    >
      <div
        class="flex justify-center items-center w-full h-full font-medium text-3xl"
      >
        {{ displayName?.charAt(0) }}
      </div>
    </button>

    <mat-menu #menuUserOptions>
      <button
        mat-menu-item
        (click)="openForm().subscribe()"
        aria-describedby="User info button"
      >
        <mat-icon>account_circle</mat-icon>
        <span i18n="@@shared.label.info">Thông tin</span>
      </button>
      <button mat-menu-item (click)="logout()" aria-describedby="Logout button">
        <mat-icon>logout</mat-icon>
        <span i18n="@@button.logout">Đăng xuất</span>
      </button>
    </mat-menu>
  `,
  styles: [
    `
      :host {
        --mat-icon-button-state-layer-color: var(--mat-sys-primary);
      }
    `,
  ],
})
export class UserProfile {
  private _service = inject(AuthService);
  readonly user = this._service.user;

  openForm = DialogForm.openUserForm.bind({
    matDialog: inject(MatDialog),
    authService: this._service,
  });

  logout(): void {
    this._service.logout();
  }
}
