import { Component, inject, signal } from '@angular/core';
import {
  ReactiveFormsModule,
  FormsModule,
  FormControl,
  FormGroup,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import {
  MAT_FORM_FIELD_DEFAULT_OPTIONS,
  MatFormFieldModule,
} from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { AuthService } from '../../services/auth.service';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { ValidationMessages } from '@next/d-mat-component';
import { HttpContext, HttpErrorResponse } from '@angular/common/http';
import { ENABLE_ERROR_ALERT } from '@next.client/shared';

@Component({
  selector: 'login',
  imports: [
    ReactiveFormsModule,
    FormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    ValidationMessages,
    RouterModule,
  ],
  template: `
    <section class="z-0">
      <div class="dots overflow-hidden">
        @for (dot of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]; track dot) {
        <span #dotRef (click)="triggerDot(dotRef)"></span>
        }
      </div>
    </section>
    <article
      class="relative p-5 py-8 mx-3 mt-[-175px] w-full z-10 backdrop-blur-md shadow-md bg-white/10 rounded-2xl sm:px-10 sm:w-fit"
    >
      <section>
        <h1
          class="text-3xl font-bold mb-5 text-center text-[var(--mat-sys-primary)]"
          i18n="@@login.page.title"
        >
          Đăng nhập
        </h1>
      </section>
      <section>
        <form class="flex flex-col gap-1 sm:min-w-[360px]" autocomplete="off">
          <mat-form-field>
            <mat-label i18n="@@account.label.username">Tên tài khoản</mat-label>
            <input matInput [formControl]="userNameControl" />
            <mat-error
              d-validation-messages
              i18n-label="@@account.label.username"
              label="Tên tài khoản"
            ></mat-error>
          </mat-form-field>

          <mat-form-field>
            <mat-label i18n="@@shared.label.password">Mật khẩu</mat-label>
            <button
              aria-describedby="Toggle password visible"
              class="me-2"
              mat-icon-button
              matSuffix
              (click)="passwordVisible.set(!passwordVisible())"
              type="button"
            >
              <mat-icon>{{
                passwordVisible() ? 'visibility' : 'visibility_off'
              }}</mat-icon>
            </button>
            <input
              matInput
              [formControl]="passwordControl"
              [type]="passwordVisible() ? 'text' : 'password'"
            />
            <mat-error
              d-validation-messages
              i18n-label="@@shared.label.password"
              label="Mật khẩu"
            ></mat-error>
          </mat-form-field>

          <p [class.hidden]="!errorMessage()" class="text-red-500 text-sm mb-1">
            {{ errorMessage() }}
          </p>

          <!--prettier-ignore-->
          <button
              (click)="login()"
              type="submit"
              mat-flat-button
              aria-describedby="Login button"
              class="mt-2"
              i18n="@@button.login"
            >Đăng nhập</button>
        </form>
      </section>
      <section class="mt-3">
        <a
          class="no-underline text-sm font-medium text-[var(--mat-sys-primary)]"
          [routerLink]="['auth', 'forgot-password']"
          i18n="@@button.forgotPassword"
          >Quên mật khẩu?</a
        >
      </section>
    </article>
  `,
  styles: [
    `
      :host {
        @apply absolute inset-0 flex flex-col justify-center items-center;
      }

      $color_one: #ab49de;
      $color_two: #5b41f2;

      mat-form-field {
        width: 100%;
      }

      input::-ms-reveal {
        display: none;
      }

      .dots {
        position: absolute;
        top: 0;
        right: 0;
        bottom: 0;
        left: 0;

        span {
          position: absolute;
          border-radius: 50%;
          background-image: linear-gradient(45deg, $color_one, $color_two);
          border-radius: 38% 62% 55% 45% / 32% 53% 47% 68%;
          animation: wave 7s linear infinite;

          &:nth-child(1) {
            top: 10%;
            left: 1323px;
            width: 180px;
            height: 180px;
          }

          &:nth-child(2) {
            top: 70px;
            left: 180px;
            width: 50px;
            height: 50px;
            border-radius: 38% 62% 33% 67% / 60% 53% 47% 40%;
            transform: rotate(90deg);
          }

          &:nth-child(3) {
            left: 1419px;
            bottom: 20px;
            width: 80px;
            height: 80px;
            border-radius: 38% 62% 55% 45% / 52% 53% 47% 48%;

            @apply max-sm:-bottom-[5px] max-sm:-left-[22px];
          }

          &:nth-child(4) {
            bottom: 70px;
            left: 240px;
            width: 180px;
            height: 180px;
            border-radius: 38% 62% 55% 45% / 52% 53% 47% 48%;
          }

          &:nth-child(5) {
            left: 1374px;
            bottom: 80px;
            width: 25px;
            height: 25px;
            border-radius: 38% 62% 55% 45% / 52% 53% 47% 48%;
          }

          &:nth-child(6) {
            top: 12%;
            left: 480px;
            width: 20px;
            height: 20px;
          }

          &:nth-child(7) {
            top: 30%;
            left: 400px;
            width: 80px;
            height: 80px;
          }

          &:nth-child(8) {
            bottom: 80px;
            left: 450px;
            width: 30px;
            height: 30px;
          }

          &:nth-child(9) {
            top: 9%;
            left: 1278px;
            width: 25px;
            height: 25px;
          }

          &:nth-child(10) {
            bottom: 25%;
            left: 881px;
            width: 25px;
            height: 25px;

            @apply max-sm:bottom-[67%] max-sm:left-[46px];
          }
        }
      }
    `,
  ],
  providers: [
    {
      provide: MAT_FORM_FIELD_DEFAULT_OPTIONS,
      useValue: {
        subscriptSizing: 'fixed',
        appearance: 'fill',
        hideRequiredMarker: true,
      },
    },
  ],
})
export class Login {
  private readonly _service = inject(AuthService);
  private readonly _route = inject(ActivatedRoute);
  private readonly _router = inject(Router);

  userNameControl: FormControl = new FormControl('', [Validators.required]);
  passwordControl: FormControl = new FormControl('', [Validators.required]);
  loginForm: FormGroup = new FormGroup({
    userName: this.userNameControl,
    password: this.passwordControl,
  });

  errorMessage = signal<string | null>(null);
  passwordVisible = signal(false);

  login() {
    const { userName, password } = this.loginForm.value;

    if (this.loginForm.valid) {
      this._service
        .login(
          userName,
          password,
          new HttpContext().set(ENABLE_ERROR_ALERT, false)
        )
        .subscribe({
          next: (outcome) => {
            // 2FA: AuthService đã chuyển sang trang nhập OTP
            if (outcome !== 'authenticated') return;

            const redirectUrl =
              this._route.snapshot.queryParams['returnUrl'] || '/dashboard';
            this._router.navigateByUrl(redirectUrl);
          },
          error: (error: HttpErrorResponse) => {
            if (error.status === 0) {
              this.errorMessage.set(
                $localize`:@@login.message.server:Máy chủ không hoạt động. Vui lòng thử lại sau!`
              );
            } else if (error.status === 400 || error.status === 401) {
              this.errorMessage.set(
                $localize`:@@login.message.unauthorized:Tài khoản hoặc mật khẩu không đúng. Vui lòng thử lại!`
              );
            } else {
              this.errorMessage.set(
                error.error?.message ||
                  $localize`:@@login.message.server:Máy chủ không hoạt động. Vui lòng thử lại sau!`
              );
            }
          },
        });
    }
  }

  protected triggerDot(element: HTMLSpanElement): void {
    element.style.animation = 'wave 1s linear infinite';

    setTimeout(() => {
      element.style.animation = 'wave 7s linear infinite';
    }, 1400);
  }
}
