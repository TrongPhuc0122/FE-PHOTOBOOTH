import { coerceBooleanProperty } from '@angular/cdk/coercion';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { ReceiptService } from '../services/receipt.service';
import {
  Receipt,
  ReceiptStatus,
  ReceiptStatusTrans,
  ReceivedFromType,
} from '../models/transaction/receipt';
import { Clipboard } from '@angular/cdk/clipboard';
import {
  getFilePreviewerByExtension,
  getFileType,
} from '../utils/common-utils';
import { HttpContext } from '@angular/common/http';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import {
  NumericPipe,
  SKIP_LOADING,
} from '@next/d-mat-component';
import { environment } from 'apps/NEXT.Retail/src/environments/environment.development';
import {
  CopiableDirective,
  ENABLE_ALERT,
  FilesDisplayerComponent,
} from '@next.client/shared';
import { DatePipe } from '@angular/common';
import { DNotification, DNotificationType } from '@next.client/d-mat-kit';

@Component({
  selector: 'receipt-detail',
  imports: [
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    DatePipe,
    NumericPipe,
    FilesDisplayerComponent,
    CopiableDirective,
  ],
  template: `
    <article
      class="relative border border-[var(--mat-sys-outline-variant)] rounded-xl"
      [class.min-h-20]="status() !== 'loaded'"
    >
      @if (status() === 'loading') {
      <div
        class="absolute inset-0 grid place-content-center bg-black/15 rounded-xl"
      >
        <mat-spinner [diameter]="40"></mat-spinner>
      </div>
      } @if (status() === 'error') {
      <div class="flex flex-col items-center justify-center my-2">
        <img class="max-w-11" src="images/not-found.png" alt="Not found" />
        <p class="text-[var(--mat-sys-outline)]" i18n="@@receipt.message.error">
          Lỗi khi truy xuất dữ liệu phiếu thu
        </p>
      </div>

      } @if (detail()) { @let _detail = detail()!;
      <div class="px-4 sm:px-8 flex flex-col gap-3 pt-2 mb-2 pb-3">
        <section class="grid grid-cols-1 lg:grid-cols-3 gap-x-8">
          <div class="col">
            <div class="row">
              <span i18n="@@receipt.label.code">Mã phiếu thu</span>
              <p
                class="font-medium text-[var(--mat-sys-primary)] text-overflow-1 max-w-full"
                d-copiable
              >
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
              <span i18n="@@receipt.label.type">Loại thu</span>
              <p>{{ _detail.type.name }}</p>
            </div>

            <div class="row">
              <span i18n="@@receipt.label.toFund">Sổ quỹ thu</span>
              <p>{{ _detail.toFund.name }}</p>
            </div>

            @let receivedFrom = _detail.receivedFromType;
            <div class="row">
              @if (receivedFrom == ReceivedFromType.Supplier) {
              <span i18n="@@receipt.label.fromSupplier">Từ nhà cung cấp</span>
              } @else if (receivedFrom == ReceivedFromType.Customer) {
              <span i18n="@@receipt.label.fromCustomer">Từ khách hàng</span>
              } @else if (receivedFrom == ReceivedFromType.FinanceFund) {
              <span i18n="@@receipt.label.fromFund">Từ sổ quỹ</span>
              } @else {
              <span i18n="@@receipt.label.fromBankAccount">Từ TKNH</span>
              }
              <p>{{ _detail.receivedFrom.name }}</p>
            </div>

            <div class="row">
              <span i18n="@@shared.label.status">Trạng thái</span>
              <p
                [class]="
                  _detail.status == ReceiptStatus.Cancelled
                    ? 'text-[var(--mat-sys-error)]'
                    : _detail.status == ReceiptStatus.Completed
                    ? 'text-[var(--mat-extended-color-success-color)]'
                    : 'text-[var(--mat-sys-primary)]'
                "
              >
                {{ ReceiptStatusTrans[_detail.status] }}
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

        <section class="flex justify-end flex-wrap gap-3">
          <button
            mat-button
            (click)="copyUrl(_detail.code!)"
            aria-describedby="Copy url to payment button"
          >
            <mat-icon>content_copy</mat-icon>
            <span i18n="@@button.copy">Sao chép đường dẫn</span>
          </button>

          @if (!readonly() && _detail.status === ReceiptStatus.Completed) {
          <button
            mat-button
            class="error"
            aria-describedby="Cancel payment button"
            (click)="cancel()"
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
export class ReceiptDetail {
  id = input.required<number>();
  readonly = input<boolean, boolean | string>(false, {
    transform: (v: boolean | string) => coerceBooleanProperty(v),
  });
  cancelled = output<void>();

  private readonly _notification = inject(DNotification);
  private readonly _service = inject(ReceiptService);
  private readonly _clipboard = inject(Clipboard);

  ReceivedFromType = ReceivedFromType;

  ReceiptStatus = ReceiptStatus;

  ReceiptStatusTrans = ReceiptStatusTrans;

  protected readonly status = signal<'idle' | 'loading' | 'loaded' | 'error'>(
    'idle'
  );

  protected readonly detail = signal<Receipt | null>(null);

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
        message: $localize`:@@receipt.message.copy:Đường dẫn đến phiếu thu ${code} đã được sao chép!`,
      });
    }
  }

  cancel(): void {
    this._notification.notify({
      type: DNotificationType.Warn,
      message: $localize`:@@receipt.message.cancel:Bạn đang yêu cầu hủy phiếu thu ${
        this.detail()!.code
      }. Yêu cầu này sẽ không thể hoàn tác, hãy xác nhận!`,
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
