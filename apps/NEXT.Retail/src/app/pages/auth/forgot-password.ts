import { Component, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { AuthService } from '../../services/auth.service';
import { ValidationMessages } from '@next/d-mat-component';
import {
  ENABLE_ALERT,
  ERROR_MESSAGE,
  SUCCESS_MESSAGE,
} from '@next.client/shared';
import { HttpContext } from '@angular/common/http';

@Component({
  selector: 'forgot-password',
  imports: [
    MatFormFieldModule,
    MatInputModule,
    ReactiveFormsModule,
    ValidationMessages,
    MatButtonModule,
  ],
  template: `
    <article
      class="p-5 py-8 mx-3 mt-[-175px] w-full z-10 bg-white/10 shadow-md rounded-2xl sm:px-10 sm:w-fit"
    >
      <section>
        <h1
          class="text-3xl font-bold mb-5 text-center text-[var(--mat-sys-primary)]"
          i18n="@@password.page.forgot.title"
        >
          Quên mật khẩu
        </h1>
      </section>
      <section>
        <form class="flex flex-col gap-3 min-w-[360px]" autocomplete="off">
          <mat-form-field>
            <mat-label>Email</mat-label>
            <input matInput [formControl]="emailControl" />
            <mat-error d-validation-messages label="Email"></mat-error>
          </mat-form-field>

          <button
            (click)="submit()"
            type="button"
            mat-flat-button
            aria-describedby="Send reset password email button"
            i18n="@@password.button.forgot.send"
          >
            Gửi mã khôi phục mật khẩu
          </button>
        </form>
      </section>
    </article>
  `,
  styles: [
    `
      :host {
        @apply absolute inset-0 flex flex-col justify-center items-center;
      }
    `,
  ],
})
export class ForgotPassword {
  private readonly _service = inject(AuthService);

  emailControl = new FormControl<string | null>(null, Validators.required);

  submit(): void {
    if (this.emailControl.valid)
      this._service
        .forgotPassword(
          this.emailControl.value!,
          new HttpContext()
            .set(ENABLE_ALERT, true)
            .set(
              ERROR_MESSAGE,
              $localize`:@@password.message.forgot.error:Yêu cầu gửi email khôi phục mật khẩu thất bại. Vui lòng liên hệ quản trị viên để được hỗ trợ!`
            )
            .set(
              SUCCESS_MESSAGE,
              $localize`:@@password.message.forgot.success:Yêu cầu gửi email khôi phục mật khẩu thành công!`
            )
        )
        .subscribe();
    else this.emailControl.markAsTouched();
  }
}
