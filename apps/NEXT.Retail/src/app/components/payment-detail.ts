import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import {
  Payment,
  PaidForType,
  PaymentStatus,
  PaymentStatusTrans,
} from '../models/transaction/payment';
import { PaymentService } from '../services/payment.service';
import { HttpContext } from '@angular/common/http';
import { Clipboard } from '@angular/cdk/clipboard';
import { coerceBooleanProperty } from '@angular/cdk/coercion';
import { NumericPipe, SKIP_LOADING } from '@next/d-mat-component';
import {
  getFilePreviewerByExtension,
  getFileType,
} from '../utils/common-utils';
import { environment } from 'apps/NEXT.Retail/src/environments/environment.development';
import {
  AuthorizeDirective,
  CopiableDirective,
  ENABLE_ALERT,
  FilesDisplayerComponent,
} from '@next.client/shared';
import { DatePipe } from '@angular/common';
import { DNotification, DNotificationType } from '@next.client/d-mat-kit';

@Component({
  selector: 'payment-detail',
  imports: [
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    DatePipe,
    NumericPipe,
    FilesDisplayerComponent,
    AuthorizeDirective,
    CopiableDirective,
  ],
  template: `
    <article
      class="relative border border-[var(--mat-sys-outline-variant)] rounded-xl"
      [class.min-h-20]="status() !== 'loaded'"
    >
      @if (status() === 'loading') {
      <div
        class="absolute w-full h-full flex justify-center items-center bg-black/15 z-10 rounded-xl"
      >
        <mat-spinner [diameter]="40"></mat-spinner>
      </div>
      } @else if (status() === 'error') {
      <div class="flex flex-col items-center justify-center my-2">
        <img class="max-w-11" src="images/not-found.png" alt="Not found" />
        <p class="text-[var(--mat-sys-outline)]" i18n="@@payment.message.error">
          Có lỗi xảy ra khi truy xuất dữ liệu phiếu chi
        </p>
      </div>

      } @if (detail()) { @let _detail = detail()!;
      <div class="px-4 sm:px-8 flex flex-col gap-3 pt-2 mb-2">
        <section class="grid grid-cols-1 lg:grid-cols-3 gap-x-8">
          <div class="col">
            <div class="row">
              <span i18n="@@shared.label.voucherCode">Mã phiếu</span>
              <p class="font-medium text-[var(--mat-sys-primary)]" d-copiable>
                {{ _detail.code }}
              </p>
            </div>

            <div class="row">
              <span i18n="@@shared.label.createdTime">Thời gian tạo</span>
              <p>
                {{ _detail.createdTime! | date }}
              </p>
            </div>

            <div class="row">
              <span i18n="@@shared.label.amount">Giá trị</span>
              <p>{{ _detail.amount | numeric }}</p>
            </div>

            <div class="row">
              <span i18n="@@shared.label.createdBy">Người tạo</span>
              <p>{{ _detail.createdBy }}</p>
            </div>
          </div>
          <div class="col">
            <div class="row">
              <span i18n="@@payment.label.type">Loại chi</span>
              <p>{{ _detail.type.name }}</p>
            </div>

            <div class="row">
              <span i18n="@@payment.label.fromFund">Sổ quỹ chi</span>
              <p>{{ _detail.fromFund.name }}</p>
            </div>

            @let paidFor = _detail.paidForType;
            <div class="row">
              @if (paidFor == PaidForType.Supplier) {
              <span i18n="@@payment.label.toSupplier">Đến nhà cung cấp</span>
              } @else if (paidFor == PaidForType.Customer) {
              <span i18n="@@payment.label.toCustomer">Đến khách hàng</span>
              } @else if (paidFor == PaidForType.FinanceFund) {
              <span i18n="@@payment.label.toFund">Đến sổ quỹ</span>
              } @else {
              <span i18n="@@payment.label.toBankAccount">Đến TKNH</span>
              }
              <p>{{ _detail.paidFor.name }}</p>
            </div>

            <div class="row">
              <span i18n="@@shared.label.status">Trạng thái</span>
              <p
                [class]="
                  _detail.status == PaymentStatus.Cancelled
                    ? 'text-[var(--mat-sys-error)]'
                    : _detail.status == PaymentStatus.Completed
                    ? 'text-[var(--mat-extended-color-success-color)]'
                    : 'text-[var(--mat-sys-primary)]'
                "
              >
                {{ PaymentStatusTrans[_detail.status] }}
              </p>
            </div>
          </div>
          <div>
            <mat-icon class="text-gray-500 scale-[0.8] translate-y-2 me-1">
              edit
            </mat-icon>
            <span class="text-sm/7" [class.text-gray-500]="!_detail.note">
              @if (_detail.note) {
              {{ _detail.note }}
              } @else {
              <span i18n="@@shared.label.note">Ghi chú</span>
              }
            </span>
          </div>
        </section>

        <section>
          <h4 class="font-medium mb-3" i18n="@@shared.label.attachments">
            Tệp đính kèm:
          </h4>
          <files-displayer [files]="displayFiles()"></files-displayer>
        </section>

        <section class="flex justify-end flex-wrap gap-3 pb-3">
          <button
            mat-button
            (click)="copyUrl(_detail.code!)"
            aria-describedby="Copy url to payment button"
          >
            <mat-icon>content_copy</mat-icon>
            <span i18n="@@button.copy">Sao chép đường dẫn</span>
          </button>

          @if (!readonly() && _detail.status === PaymentStatus.Completed) {
          <button
            mat-button
            class="error"
            aria-describedby="Cancel payment button"
            (click)="cancel()"
            authBy="UpdatePayment"
          >
            <mat-icon>delete</mat-icon>
            <span i18n="@@button.cancel">Hủy bỏ</span>
          </button>
          }
        </section>
      </div>
      }
    </article>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [
    `
      .col {
        @apply flex flex-col;
      }

      .row {
        @apply flex gap-2 border-b border-[var(--mat-sys-outline-variant)] py-3 sm:grid sm:grid-cols-[130px_1fr] last:border-b-0 first:*:after:content-[':'];
      }
    `,
  ],
})
export class PaymentDetail {
  id = input.required<number>();
  readonly = input<boolean, boolean | string>(false, {
    transform: (v: boolean | string) => coerceBooleanProperty(v),
  });
  cancelled = output<void>();

  private readonly _notification = inject(DNotification);
  private readonly _service = inject(PaymentService);
  private readonly _clipboard = inject(Clipboard);

  protected readonly status = signal<'idle' | 'loading' | 'loaded' | 'error'>(
    'idle'
  );

  PaidForType = PaidForType;

  PaymentStatus = PaymentStatus;

  PaymentStatusTrans = PaymentStatusTrans;

  detail = signal<Payment | null>(null);

  displayFiles = computed(() =>
    (this.detail()?.voucherFiles || []).map((f) => {
      const fileType = getFileType(f.fileName);

      return {
        name: f.fileName,
        extension: fileType,
        previewer: getFilePreviewerByExtension(fileType),
        url: `${environment.apiUrl}/${f.filePath}`,
      };
    })
  );

  ngOnInit(): void {
    this.status.set('loading');
    this._service
      .fetchById(this.id(), new HttpContext().set(SKIP_LOADING, true))
      .subscribe({
        error: () => this.status.set('error'),
        next: (response) => {
          this.detail.set(response);
          this.status.set('loaded');
        },
      });
  }

  copyUrl(code: string): void {
    const { protocol, host, pathname } = window.location;
    const url = `${protocol}//${host}${pathname}/${code}`;
    if (this._clipboard.copy(url)) {
      this._notification.toast({
        type: DNotificationType.Success,
        message: $localize`:@@payment.message.copy:Đường dẫn đến phiếu chi *${code}* đã được sao chép!`,
      });
    }
  }

  cancel(): void {
    this._notification.notify({
      type: DNotificationType.Warn,
      message: $localize`:@@payment.message.cancel:Bạn đang yêu cầu hủy phiếu chi *${
        this.detail()!.code
      }*. Yêu cầu này sẽ không thể hoàn tác, hãy xác nhận!`,
      action: {
        callback: () => {
          this._service
            .cancel(
              this.detail()!.id,
              new HttpContext().set(ENABLE_ALERT, true)
            )
            .subscribe(() => this.cancelled.emit());
        },
      },
    });
  }
}
