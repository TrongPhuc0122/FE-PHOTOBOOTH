import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { Camera, Printer, System } from '../../models/phototak/setting';

type SettingLike = { camera: Camera; printer: Printer; system: System };

type Field = { path: string; label: string; unit?: string };
type Group = { title: string; icon: string; fields: Field[] };

/** Nhãn hiển thị cho từng trường cấu hình booth. */
export const BOOTH_SETTING_GROUPS: Group[] = [
  {
    title: $localize`:@@photobooth.camera:Máy ảnh`,
    icon: 'photo_camera',
    fields: [
      { path: 'camera.ae', label: $localize`:@@photobooth.aeMode:Chế độ AE` },
      { path: 'camera.iso', label: 'ISO' },
      { path: 'camera.tv', label: $localize`:@@photobooth.shutterSpeedTv:Tốc độ (Tv)` },
      { path: 'camera.av', label: $localize`:@@photobooth.apertureAv:Khẩu độ (Av)` },
      { path: 'camera.exposure', label: $localize`:@@photobooth.exposureCompensation:Bù sáng` },
      { path: 'camera.wb', label: $localize`:@@photobooth.whiteBalance:Cân bằng trắng` },
      { path: 'camera.metering', label: $localize`:@@photobooth.metering:Đo sáng` },
      { path: 'camera.quality', label: $localize`:@@photobooth.quality:Chất lượng` },
      { path: 'camera.flash', label: 'Flash' },
      { path: 'camera.afMode', label: $localize`:@@photobooth.focus:Lấy nét` },
      { path: 'camera.pictureStyle', label: 'Picture style' },
      { path: 'camera.driveMode', label: 'Drive mode' },
    ],
  },
  {
    title: $localize`:@@photobooth.printer:Máy in`,
    icon: 'print',
    fields: [
      { path: 'printer.printerDriverName', label: 'Driver' },
      { path: 'printer.colorCorrection', label: $localize`:@@photobooth.colorCorrection:Hiệu chỉnh màu` },
      { path: 'printer.autoRotate', label: $localize`:@@photobooth.autoRotate:Tự xoay` },
      { path: 'printer.borderless', label: $localize`:@@photobooth.borderlessPrinting:In tràn viền` },
      { path: 'printer.halfCut', label: $localize`:@@photobooth.cutInHalf:Cắt đôi` },
    ],
  },
  {
    title: $localize`:@@photobooth.system:Hệ thống`,
    icon: 'settings',
    fields: [
      { path: 'system.default.language', label: $localize`:@@photobooth.language:Ngôn ngữ` },
      { path: 'system.default.country', label: $localize`:@@photobooth.country:Quốc gia` },
      { path: 'system.default.runMode', label: $localize`:@@photobooth.runMode:Chế độ chạy` },
      { path: 'system.default.server', label: 'Server' },
      { path: 'system.default.serverAddress', label: $localize`:@@photobooth.serverAddress:Địa chỉ server` },
    ],
  },
  {
    title: $localize`:@@photobooth.timeouts:Thời gian chờ`,
    icon: 'timer',
    fields: [
      { path: 'system.timer.previewSeconds', label: $localize`:@@photobooth.preview:Xem trước`, unit: $localize`:@@photobooth.seconds:giây` },
      { path: 'system.timer.selectScreenSeconds', label: $localize`:@@photobooth.screenSelection:Chọn màn hình`, unit: $localize`:@@photobooth.seconds:giây` },
      { path: 'system.timer.selectPhotoSeconds', label: $localize`:@@photobooth.photoSelection:Chọn ảnh`, unit: $localize`:@@photobooth.seconds:giây` },
      { path: 'system.timer.selectFilterSeconds', label: $localize`:@@photobooth.filterSelection:Chọn filter`, unit: $localize`:@@photobooth.seconds:giây` },
      { path: 'system.timer.selectVoucherSeconds', label: $localize`:@@photobooth.voucherSelection:Chọn voucher`, unit: $localize`:@@photobooth.seconds:giây` },
      { path: 'system.timer.paymentMethodSeconds', label: $localize`:@@photobooth.paymentSelection:Chọn thanh toán`, unit: $localize`:@@photobooth.seconds:giây` },
      { path: 'system.timer.unitPricePaymentSeconds', label: $localize`:@@photobooth.unitPricePayment:Thanh toán đơn giá`, unit: $localize`:@@photobooth.seconds:giây` },
      { path: 'system.timer.paymentWaitSeconds', label: $localize`:@@photobooth.awaitingPayment:Chờ thanh toán`, unit: $localize`:@@photobooth.seconds:giây` },
      { path: 'system.timer.printWaitSeconds', label: $localize`:@@photobooth.waitingForPrint:Chờ in`, unit: $localize`:@@photobooth.seconds:giây` },
      { path: 'system.timer.errorScreenSeconds', label: $localize`:@@photobooth.errorScreen:Màn hình lỗi`, unit: $localize`:@@photobooth.seconds:giây` },
    ],
  },
  {
    title: $localize`:@@photobooth.photoCapture:Chụp ảnh`,
    icon: 'burst_mode',
    fields: [
      { path: 'system.capture.totalShots', label: $localize`:@@photobooth.totalShots:Tổng số kiểu` },
      { path: 'system.capture.shotsFor4Cut', label: $localize`:@@photobooth.shots4cut:Số kiểu (4 cut)` },
      { path: 'system.capture.shotsFor8Cut', label: $localize`:@@photobooth.shots8cut:Số kiểu (8 cut)` },
      { path: 'system.capture.autoCaptureCountdown', label: $localize`:@@photobooth.countdown:Đếm ngược`, unit: $localize`:@@photobooth.seconds:giây` },
      { path: 'system.capture.maxThumbnails', label: $localize`:@@photobooth.maxThumbnails:Thumbnail tối đa` },
      { path: 'system.capture.evfGcIntervalSeconds', label: $localize`:@@photobooth.evfGcInterval:Chu kỳ GC EVF`, unit: $localize`:@@photobooth.seconds:giây` },
      { path: 'system.capture.evfOffMs', label: $localize`:@@photobooth.evfOff:Tắt EVF`, unit: 'ms' },
    ],
  },
  {
    title: $localize`:@@photobooth.audio:Âm thanh`,
    icon: 'volume_up',
    fields: [
      { path: 'system.audio.voiceGuide', label: $localize`:@@photobooth.voiceGuide:Hướng dẫn giọng nói` },
      { path: 'system.audio.backgroundMusic', label: $localize`:@@photobooth.backgroundMusic:Nhạc nền` },
      { path: 'system.audio.printBackgroundMusic', label: $localize`:@@photobooth.printingMusic:Nhạc khi in` },
      { path: 'system.audio.volume', label: $localize`:@@photobooth.volume:Âm lượng` },
    ],
  },
];

export const readSettingPath = (source: unknown, path: string): unknown =>
  path.split('.').reduce<any>((value, key) => value?.[key], source);

/** Danh sách đường dẫn trường khác nhau giữa hai bản cấu hình. */
export const diffSettingPaths = (a: SettingLike | null | undefined, b: SettingLike | null | undefined): Set<string> => {
  const changed = new Set<string>();
  if (!a || !b) return changed;
  for (const group of BOOTH_SETTING_GROUPS) {
    for (const field of group.fields) {
      if (readSettingPath(a, field.path) !== readSettingPath(b, field.path)) changed.add(field.path);
    }
  }
  return changed;
};

/** Hiển thị một bản cấu hình booth theo nhóm; tô sáng các trường thay đổi so với `previous`. */
@Component({
  selector: 'booth-setting-view',
  imports: [CommonModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      @for (group of groups; track group.title) {
        <section class="rounded-xl border border-[var(--mat-sys-outline-variant)] p-3">
          <h4 class="mb-2 flex items-center gap-2 text-sm font-semibold">
            <mat-icon class="!h-5 !w-5 !text-[20px]">{{ group.icon }}</mat-icon>
            {{ group.title }}
          </h4>
          <dl class="m-0 grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 text-sm">
            @for (field of group.fields; track field.path) {
              <dt
                class="text-[var(--mat-sys-on-surface-variant)]"
                [class.font-semibold]="changed().has(field.path)"
              >
                {{ field.label }}
              </dt>
              <dd
                class="m-0 text-right font-medium"
                [ngClass]="changed().has(field.path) ? 'rounded bg-amber-100 px-1 text-amber-900' : ''"
              >
                @if (changed().has(field.path)) {
                  <span class="mr-1 text-xs font-normal line-through opacity-70">{{ format(previous(), field) }}</span>
                }
                {{ format(setting(), field) }}
              </dd>
            }
          </dl>
        </section>
      }
    </div>
  `,
})
export class BoothSettingView {
  readonly setting = input.required<SettingLike>();
  readonly previous = input<SettingLike | null>(null);

  readonly groups = BOOTH_SETTING_GROUPS;
  readonly changed = computed(() => diffSettingPaths(this.setting(), this.previous()));

  format(source: SettingLike | null, field: Field): string {
    const value = readSettingPath(source, field.path);
    if (value === null || value === undefined || value === '') return '-';
    if (typeof value === 'boolean') return value ? $localize`:@@photobooth.on:Bật` : $localize`:@@photobooth.off:Tắt`;
    return field.unit ? `${value} ${field.unit}` : String(value);
  }
}
