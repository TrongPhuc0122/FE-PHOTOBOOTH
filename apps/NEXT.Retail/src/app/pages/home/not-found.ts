import { Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { MatFormFieldModule } from '@angular/material/form-field';
import { ReactiveFormsModule } from '@angular/forms';

@Component({
  selector: 'not-found',
  imports: [
    MatButtonModule,
    MatIconModule,
    RouterModule,
    ReactiveFormsModule,
    MatFormFieldModule,
  ],
  template: `
    <p class="text-6xl font-semibold" i18n="@@notfound.page.title">
      Không tìm thấy trang
    </p>
    <p
      class="text-xl font-medium text-[var(--mat-sys-outline)]"
      i18n="@@notFound.message"
    >
      Xin lỗi, chúng tôi không thể tìm thấy trang bạn đang tìm kiếm.
    </p>
    <button
      mat-button
      aria-describedby="Return to dashboard button"
      [routerLink]="isAuthorized() ? ['/dashboard'] : ['/']"
    >
      <mat-icon>arrow_back</mat-icon>
      @if(isAuthorized()) {
      <span i18n="@@notFound.button.return">Về trang chủ</span>
      } @else {
      <span i18n="@@notFound.button.login">Đăng nhập</span>
      }
    </button>
  `,
  styles: [
    `
      :host {
        @apply absolute inset-0 flex flex-col justify-center items-start px-4 sm:px-10 -mt-40 h-full gap-6;
      }
    `,
  ],
})
export class NotFound {
  private readonly _service = inject(AuthService);

  isAuthorized = computed(() => !!this._service.user());
}
