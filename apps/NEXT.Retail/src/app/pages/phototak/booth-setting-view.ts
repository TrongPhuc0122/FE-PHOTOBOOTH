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
    title: 'Máy ảnh',
    icon: 'photo_camera',
    fields: [
      { path: 'camera.ae', label: 'Chế độ AE' },
      { path: 'camera.iso', label: 'ISO' },
      { path: 'camera.tv', label: 'Tốc độ (Tv)' },
      { path: 'camera.av', label: 'Khẩu độ (Av)' },
      { path: 'camera.exposure', label: 'Bù sáng' },
      { path: 'camera.wb', label: 'Cân bằng trắng' },
      { path: 'camera.metering', label: 'Đo sáng' },
      { path: 'camera.quality', label: 'Chất lượng' },
      { path: 'camera.flash', label: 'Flash' },
      { path: 'camera.afMode', label: 'Lấy nét' },
      { path: 'camera.pictureStyle', label: 'Picture style' },
      { path: 'camera.driveMode', label: 'Drive mode' },
    ],
  },
  {
    title: 'Máy in',
    icon: 'print',
    fields: [
      { path: 'printer.printerDriverName', label: 'Driver' },
      { path: 'printer.colorCorrection', label: 'Hiệu chỉnh màu' },
      { path: 'printer.autoRotate', label: 'Tự xoay' },
      { path: 'printer.borderless', label: 'In tràn viền' },
      { path: 'printer.halfCut', label: 'Cắt đôi' },
    ],
  },
  {
    title: 'Hệ thống',
    icon: 'settings',
    fields: [
      { path: 'system.default.language', label: 'Ngôn ngữ' },
      { path: 'system.default.country', label: 'Quốc gia' },
      { path: 'system.default.runMode', label: 'Chế độ chạy' },
      { path: 'system.default.server', label: 'Server' },
      { path: 'system.default.serverAddress', label: 'Địa chỉ server' },
    ],
  },
  {
    title: 'Thời gian chờ',
    icon: 'timer',
    fields: [
      { path: 'system.timer.previewSeconds', label: 'Xem trước', unit: 'giây' },
      { path: 'system.timer.selectScreenSeconds', label: 'Chọn màn hình', unit: 'giây' },
      { path: 'system.timer.selectPhotoSeconds', label: 'Chọn ảnh', unit: 'giây' },
      { path: 'system.timer.selectFilterSeconds', label: 'Chọn filter', unit: 'giây' },
      { path: 'system.timer.selectVoucherSeconds', label: 'Chọn voucher', unit: 'giây' },
      { path: 'system.timer.paymentMethodSeconds', label: 'Chọn thanh toán', unit: 'giây' },
      { path: 'system.timer.unitPricePaymentSeconds', label: 'Thanh toán đơn giá', unit: 'giây' },
      { path: 'system.timer.paymentWaitSeconds', label: 'Chờ thanh toán', unit: 'giây' },
      { path: 'system.timer.printWaitSeconds', label: 'Chờ in', unit: 'giây' },
      { path: 'system.timer.errorScreenSeconds', label: 'Màn hình lỗi', unit: 'giây' },
    ],
  },
  {
    title: 'Chụp ảnh',
    icon: 'burst_mode',
    fields: [
      { path: 'system.capture.totalShots', label: 'Tổng số kiểu' },
      { path: 'system.capture.shotsFor4Cut', label: 'Số kiểu (4 cut)' },
      { path: 'system.capture.shotsFor8Cut', label: 'Số kiểu (8 cut)' },
      { path: 'system.capture.autoCaptureCountdown', label: 'Đếm ngược', unit: 'giây' },
      { path: 'system.capture.maxThumbnails', label: 'Thumbnail tối đa' },
      { path: 'system.capture.evfGcIntervalSeconds', label: 'Chu kỳ GC EVF', unit: 'giây' },
      { path: 'system.capture.evfOffMs', label: 'Tắt EVF', unit: 'ms' },
    ],
  },
  {
    title: 'Âm thanh',
    icon: 'volume_up',
    fields: [
      { path: 'system.audio.voiceGuide', label: 'Hướng dẫn giọng nói' },
      { path: 'system.audio.backgroundMusic', label: 'Nhạc nền' },
      { path: 'system.audio.printBackgroundMusic', label: 'Nhạc khi in' },
      { path: 'system.audio.volume', label: 'Âm lượng' },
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
    if (typeof value === 'boolean') return value ? 'Bật' : 'Tắt';
    return field.unit ? `${value} ${field.unit}` : String(value);
  }
}
