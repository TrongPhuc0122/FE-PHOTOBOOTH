import { AuthorizeDirective } from '@next.client/shared';
import { Permissions } from '../../utils/permissions';
import { Component, DestroyRef, inject, OnInit, signal } from "@angular/core";
import { FormControl, FormGroup, ReactiveFormsModule } from "@angular/forms";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";
import { MatSlideToggleModule } from "@angular/material/slide-toggle";
import { MatButtonModule } from "@angular/material/button";
import { MatIconModule } from "@angular/material/icon";
import { MatCheckboxModule } from "@angular/material/checkbox";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { computed } from "@angular/core";
import { forkJoin, switchMap } from "rxjs";
import { DNotification, DNotificationType } from "@next.client/d-mat-kit";
import { PhototakSettingService } from "../../services/phototak-setting.service";
import { PhototakBoothService } from "../../services/phototak-booth.service";
import { PhototakBranchService } from "../../services/phototak-branch.service";
import { BoothOptionsDto } from "../../models/phototak/booth";
import { BranchOptionDto } from "../../models/company/phototak-branch";

interface BranchGroup {
    branch: BranchOptionDto;
    booths: BoothOptionsDto[];
}

@Component({
    selector: 'setting',
    imports: [
        AuthorizeDirective,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        MatSlideToggleModule,
        MatButtonModule,
        MatIconModule,
        MatCheckboxModule,
    ],
    template: `
        <section class="page">
            <header class="page-head">
                <div>
                    <h2 class="page-title" i18n="@@nav.label.setting">Cấu hình booth</h2>
                    <p i18n="@@photobooth.selectTheBoothsToConfigureAdjust" class="page-sub">Chọn booth cần áp dụng, chỉnh thông số rồi lưu. Booth sẽ nhận cấu hình vào giờ áp dụng.</p>
                </div>
            </header>

            <form [formGroup]="formGroup" class="layout">
                <!-- ===== Cột trái: chọn booth ===== -->
                <aside class="card targets">
                    <div class="card-head">
                        <mat-icon class="card-icon">storefront</mat-icon>
                        <div class="min-w-0">
                            <h3 i18n="@@photobooth.applyTo" class="card-title">Áp dụng cho</h3>
                            <p i18n="@@photobooth.boothsSelected" class="card-sub">{{ selectedBoothIds().length }} / {{ allBoothIds().length }} booth đã chọn</p>
                        </div>
                    </div>


                    <div class="search">
                        <mat-icon class="field-icon">search</mat-icon>
                        <input
                            type="search"
                            i18n-placeholder="@@photobooth.searchBranchesOrBooths" placeholder="Tìm chi nhánh hoặc booth"
                            [value]="search()"
                            (input)="search.set($any($event.target).value)"
                            i18n-aria-label="@@photobooth.searchBranchesOrBooths" aria-label="Tìm chi nhánh hoặc booth"
                        />
                    </div>

                    <div class="all-row">
                        <mat-checkbox i18n="@@photobooth.allBooths"
                            [checked]="isAllChecked()"
                            [indeterminate]="isAllIndeterminate()"
                            (change)="toggleAll($event.checked)">Tất cả booth</mat-checkbox>
                        @if (selectedBoothIds().length) {
                            <button i18n="@@photobooth.clearSelection" mat-button type="button" class="link-btn" (click)="toggleAll(false)">Bỏ chọn</button>
                        }
                    </div>

                    <div class="branch-list">
                        @for (group of visibleGroups(); track group.branch.branchCode) {
                            <div class="branch" [class.open]="isExpanded(group)">
                                <div class="branch-row">
                                    <mat-checkbox
                                        class="min-w-0"
                                        [checked]="isBranchChecked(group)"
                                        [indeterminate]="isBranchIndeterminate(group)"
                                        (change)="toggleBranch(group, $event.checked)">
                                        <span class="branch-name">{{ group.branch.branchName }}</span>
                                    </mat-checkbox>
                                    <button
                                        type="button"
                                        class="branch-toggle"
                                        (click)="toggleExpanded(group)"
                                        [attr.aria-expanded]="isExpanded(group)"
                                        [attr.aria-label]="expandLabel(group)">
                                        <span class="count" [class.active]="selectedCount(group) > 0">
                                            {{ selectedCount(group) }}/{{ group.booths.length }}
                                        </span>
                                        <mat-icon class="chevron">expand_more</mat-icon>
                                    </button>
                                </div>

                                @if (isExpanded(group)) {
                                    <div class="booths">
                                        @for (booth of group.booths; track booth.boothId) {
                                            <mat-checkbox
                                                [checked]="isBoothChecked(booth.boothId)"
                                                (change)="toggleBooth(booth.boothId, $event.checked)">
                                                <span class="booth-name">{{ booth.boothName }}</span>
                                            </mat-checkbox>
                                        }
                                    </div>
                                }
                            </div>
                        } @empty {
                            <p i18n="@@photobooth.noMatchingBranchesOrBooths" class="empty">Không tìm thấy chi nhánh hoặc booth phù hợp.</p>
                        }
                    </div>
                </aside>

                <!-- ===== Cột phải: thông số ===== -->
                <div class="sections">
                    <section class="card" formGroupName="camera">
                        <div class="card-head">
                            <mat-icon class="card-icon">photo_camera</mat-icon>
                            <div>
                                <h3 i18n="@@photobooth.camera" class="card-title">Máy ảnh</h3>
                                <p i18n="@@photobooth.defaultCameraCaptureSettings" class="card-sub">Thông số chụp mặc định của máy ảnh</p>
                            </div>
                        </div>
                        <div class="fields">
                            @for (f of cameraFields; track f.key) {
                                <mat-form-field appearance="outline" subscriptSizing="dynamic">
                                    <mat-label>{{ f.label }}</mat-label>
                                    <input matInput [formControlName]="f.key" />
                                </mat-form-field>
                            }
                        </div>
                    </section>

                    <section class="card" formGroupName="printer">
                        <div class="card-head">
                            <mat-icon class="card-icon">print</mat-icon>
                            <div>
                                <h3 i18n="@@photobooth.printer" class="card-title">Máy in</h3>
                                <p i18n="@@photobooth.driverAndPhotoPrintingOptions" class="card-sub">Driver và tuỳ chọn khi in ảnh</p>
                            </div>
                        </div>
                        <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-full">
                            <mat-label i18n="@@photobooth.printerDriverName">Tên driver máy in</mat-label>
                            <input matInput formControlName="printerDriverName" />
                        </mat-form-field>
                        <div class="toggles">
                            @for (t of printerToggles; track t.key) {
                                <mat-slide-toggle [formControlName]="t.key">{{ t.label }}</mat-slide-toggle>
                            }
                        </div>
                    </section>

                    <section class="card" formGroupName="system">
                        <div class="card-head">
                            <mat-icon class="card-icon">tune</mat-icon>
                            <div>
                                <h3 i18n="@@photobooth.system" class="card-title">Hệ thống</h3>
                                <p i18n="@@photobooth.languageServerTimeoutsPhotoCaptureAnd" class="card-sub">Ngôn ngữ, máy chủ, thời gian chờ, chụp ảnh và âm thanh</p>
                            </div>
                        </div>

                        <div class="sub" formGroupName="default">
                            <h4 i18n="@@photobooth.defaults" class="sub-title">Mặc định</h4>
                            <div class="fields">
                                @for (f of defaultFields; track f.key) {
                                    <mat-form-field appearance="outline" subscriptSizing="dynamic">
                                        <mat-label>{{ f.label }}</mat-label>
                                        <input matInput [formControlName]="f.key" />
                                    </mat-form-field>
                                }
                            </div>
                        </div>

                        <div class="sub" formGroupName="timer">
                            <h4 i18n="@@photobooth.timeouts" class="sub-title">Thời gian chờ</h4>
                            <div class="fields">
                                @for (f of timerFields; track f.key) {
                                    <mat-form-field appearance="outline" subscriptSizing="dynamic">
                                        <mat-label>{{ f.label }}</mat-label>
                                        <input matInput type="number" min="0" [formControlName]="f.key" />
                                        <span i18n="@@photobooth.seconds" matTextSuffix class="suffix">giây</span>
                                    </mat-form-field>
                                }
                            </div>
                        </div>

                        <div class="sub" formGroupName="capture">
                            <h4 i18n="@@photobooth.photoCapture" class="sub-title">Chụp ảnh</h4>
                            <div class="fields">
                                @for (f of captureFields; track f.key) {
                                    <mat-form-field appearance="outline" subscriptSizing="dynamic">
                                        <mat-label>{{ f.label }}</mat-label>
                                        <input matInput type="number" min="0" [formControlName]="f.key" />
                                        @if (f.suffix) {
                                            <span matTextSuffix class="suffix">{{ f.suffix }}</span>
                                        }
                                    </mat-form-field>
                                }
                            </div>
                        </div>

                        <div class="sub" formGroupName="audio">
                            <h4 i18n="@@photobooth.audio" class="sub-title">Âm thanh</h4>
                            <div class="fields">
                                <mat-form-field appearance="outline" subscriptSizing="dynamic">
                                    <mat-label i18n="@@photobooth.volume">Âm lượng</mat-label>
                                    <input matInput type="number" min="0" formControlName="volume" />
                                </mat-form-field>
                            </div>
                            <div class="toggles">
                                @for (t of audioToggles; track t.key) {
                                    <mat-slide-toggle [formControlName]="t.key">{{ t.label }}</mat-slide-toggle>
                                }
                            </div>
                        </div>
                    </section>
                </div>
            </form>

            <!-- ===== Thanh lưu ===== -->
            <footer class="actions">
                <span class="actions-info">
                    @if (selectedBoothIds().length) {
                        <span i18n="@@photobooth.appliesToBooths">Áp dụng cho <b>{{ selectedBoothIds().length }}</b> booth</span>
                    } @else {
                        <ng-container i18n="@@photobooth.noBoothsSelected">Chưa chọn booth nào</ng-container>
                    }
                </span>
                <button
                    *authBy="P.SettingWrite"
                    mat-flat-button
                    type="button"
                    [disabled]="!selectedBoothIds().length || saving()"
                    (click)="submit()">
                    <mat-icon>save</mat-icon>
                    <span>
                        @if (saving()) {
                          <ng-container i18n="@@photobooth.saving">Đang lưu…</ng-container>
                        } @else {
                          <ng-container i18n="@@photobooth.saveAndApply">Lưu và áp dụng</ng-container>
                        }
                    </span>
                </button>
            </footer>
        </section>
    `,
    styles: `
        :host {
            display: block;
            --line: var(--mat-sys-outline-variant);
            --muted: var(--mat-sys-on-surface-variant);
            --card-bg: var(--mat-sys-surface-container-lowest, var(--mat-sys-surface));
            --soft-bg: var(--mat-sys-surface-container-low);
        }

        .page { display: flex; flex-direction: column; gap: 16px; padding: 4px 8px 0; }
        @media (min-width: 640px) { .page { padding: 8px 16px 0; } }

        .page-title { font-size: 1.25rem; font-weight: 600; color: var(--mat-sys-on-surface); margin: 0; }
        .page-sub { font-size: .875rem; color: var(--muted); margin: 4px 0 0; }

        .layout { display: grid; gap: 16px; grid-template-columns: minmax(0, 1fr); align-items: start; }
        @media (min-width: 1024px) {
            .layout { grid-template-columns: minmax(300px, 360px) minmax(0, 1fr); }
            .targets { position: sticky; top: 8px; max-height: calc(100vh - 140px); }
        }

        .card {
            display: flex; flex-direction: column; gap: 16px;
            background: var(--card-bg);
            border: 1px solid var(--line);
            border-radius: 16px;
            padding: 20px;
        }
        .card-head { display: flex; align-items: flex-start; gap: 12px; }
        .card-icon {
            flex: none; width: 40px; height: 40px; font-size: 22px; line-height: 40px; text-align: center;
            border-radius: 12px; background: var(--soft-bg); color: var(--muted);
        }
        .card-title { font-size: 1rem; font-weight: 600; margin: 0; color: var(--mat-sys-on-surface); }
        .card-sub { font-size: .8125rem; color: var(--muted); margin: 2px 0 0; }

        .sections { display: flex; flex-direction: column; gap: 16px; }

        .fields { display: grid; gap: 12px; grid-template-columns: minmax(0, 1fr); }
        @media (min-width: 640px) { .fields { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        @media (min-width: 1280px) { .fields { grid-template-columns: repeat(3, minmax(0, 1fr)); } }

        .toggles {
            display: grid; gap: 12px 24px; grid-template-columns: minmax(0, 1fr);
            padding: 14px 16px; border-radius: 12px; background: var(--soft-bg);
        }
        @media (min-width: 640px) { .toggles { grid-template-columns: repeat(2, minmax(0, 1fr)); } }

        .sub { display: flex; flex-direction: column; gap: 12px; padding-top: 16px; border-top: 1px solid var(--line); }
        .sub-title {
            margin: 0; font-size: .75rem; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: var(--muted);
        }
        .suffix { color: var(--muted); font-size: .8125rem; }
        .field-icon { color: var(--muted); }

        /* ----- Chọn booth ----- */
        .targets { gap: 12px; min-height: 0; }
        .search {
            display: flex; align-items: center; gap: 8px; height: 40px; padding: 0 12px;
            border: 1px solid var(--line); border-radius: 999px; background: var(--soft-bg);
        }
        .search:focus-within { border-color: var(--mat-sys-primary); }
        .search input {
            flex: 1; min-width: 0; border: 0; outline: 0; background: transparent;
            font: inherit; font-size: .875rem; color: var(--mat-sys-on-surface);
        }
        .all-row {
            display: flex; align-items: center; justify-content: space-between; gap: 8px;
            padding-bottom: 8px; border-bottom: 1px solid var(--line); font-weight: 500;
        }
        .link-btn { color: var(--muted); }

        .branch-list { display: flex; flex-direction: column; gap: 4px; overflow-y: auto; min-height: 0; margin: 0 -8px; padding: 0 8px; }
        .branch { border-radius: 12px; }
        .branch.open { background: var(--soft-bg); }
        .branch-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding-right: 4px; }
        .branch-row mat-checkbox { flex: 1; min-width: 0; }
        /* Cho nhãn checkbox co lại để tên dài hiện "…" thay vì đè lên số đếm */
        .branch-row mat-checkbox ::ng-deep .mdc-form-field,
        .booths mat-checkbox ::ng-deep .mdc-form-field { display: flex; min-width: 0; max-width: 100%; }
        .branch-row mat-checkbox ::ng-deep label,
        .booths mat-checkbox ::ng-deep label { min-width: 0; overflow: hidden; }
        .booths mat-checkbox { min-width: 0; }
        .branch-name, .booth-name { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .branch-name { font-weight: 500; }
        .branch-toggle {
            display: flex; align-items: center; gap: 2px; flex: none;
            border: 0; background: transparent; cursor: pointer; color: var(--muted);
            padding: 4px 4px 4px 8px; border-radius: 999px; font: inherit;
        }
        .branch-toggle:hover { background: var(--mat-sys-surface-container-high); }
        .branch-toggle:focus-visible { outline: 2px solid var(--mat-sys-primary); outline-offset: 1px; }
        .chevron { transition: transform .2s; }
        .branch.open .chevron { transform: rotate(180deg); }
        .count {
            font-size: .75rem; font-variant-numeric: tabular-nums; padding: 1px 8px; border-radius: 999px;
            border: 1px solid var(--line);
        }
        .count.active { color: var(--mat-sys-primary); border-color: currentColor; }
        .booths {
            display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
            padding: 0 8px 8px 28px;
        }
        .empty { font-size: .875rem; color: var(--muted); text-align: center; padding: 16px 0; margin: 0; }

        /* ----- Thanh lưu ----- */
        .actions {
            position: sticky; bottom: 0; z-index: 2;
            display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
            margin: 0 -8px; padding: 12px 16px;
            background: color-mix(in srgb, var(--mat-sys-surface) 92%, transparent);
            backdrop-filter: blur(6px);
            border-top: 1px solid var(--line);
        }
        @media (min-width: 640px) { .actions { margin: 0 -16px; padding: 12px 24px; } }
        .actions-info { font-size: .875rem; color: var(--muted); }
        .actions-info b { color: var(--mat-sys-on-surface); font-weight: 600; }

        @media (prefers-reduced-motion: reduce) { .chevron { transition: none; } }
    `,
})
export class SettingTable implements OnInit {
    readonly P = Permissions;
    private readonly _service = inject(PhototakSettingService);
    private readonly _boothService = inject(PhototakBoothService);
    private readonly _branchService = inject(PhototakBranchService);
    private readonly _destroyRef = inject(DestroyRef);

    private branches = signal<BranchOptionDto[]>([]);
    private booths = signal<BoothOptionsDto[]>([]);
    readonly selectedBoothIds = signal<string[]>([]);
    readonly saving = signal(false);
    private readonly _notification = inject(DNotification);

    // ===== Giao diện chọn booth =====
    readonly search = signal('');
    private readonly expanded = signal<Set<string>>(new Set());

    /** Nhóm đang hiển thị theo ô tìm kiếm (khớp tên chi nhánh thì giữ cả chi nhánh). */
    readonly visibleGroups = computed<BranchGroup[]>(() => {
        const q = this.normalize(this.search());
        if (!q) return this.branchGroups();
        return this.branchGroups()
            .map((g) =>
                this.normalize(g.branch.branchName).includes(q)
                    ? g
                    : { ...g, booths: g.booths.filter((b) => this.normalize(b.boothName).includes(q)) }
            )
            .filter((g) => g.booths.length > 0);
    });

    // ===== Danh sách ô nhập (gọn template) =====
    readonly cameraFields = [
        { key: 'ae', label: 'AE' },
        { key: 'iso', label: 'ISO' },
        { key: 'tv', label: $localize`:@@photobooth.tvShutterSpeed:Tv (tốc độ màn trập)` },
        { key: 'av', label: $localize`:@@photobooth.avAperture:Av (khẩu độ)` },
        { key: 'exposure', label: 'Exposure' },
        { key: 'wb', label: $localize`:@@photobooth.wbWhiteBalance:WB (cân bằng trắng)` },
        { key: 'metering', label: 'Metering' },
        { key: 'quality', label: 'Quality' },
        { key: 'flash', label: 'Flash' },
        { key: 'afMode', label: 'AF Mode' },
        { key: 'pictureStyle', label: 'Picture Style' },
        { key: 'driveMode', label: 'Drive Mode' },
    ];
    readonly printerToggles = [
        { key: 'colorCorrection', label: $localize`:@@photobooth.colorCorrection:Hiệu chỉnh màu` },
        { key: 'autoRotate', label: $localize`:@@photobooth.autoRotate2:Tự động xoay` },
        { key: 'borderless', label: $localize`:@@photobooth.borderlessPrinting2:In không viền` },
        { key: 'halfCut', label: $localize`:@@photobooth.cutInHalf2:Cắt nửa` },
    ];
    readonly defaultFields = [
        { key: 'language', label: $localize`:@@photobooth.language:Ngôn ngữ` },
        { key: 'country', label: $localize`:@@photobooth.country:Quốc gia` },
        { key: 'runMode', label: $localize`:@@photobooth.runMode:Chế độ chạy` },
        { key: 'server', label: $localize`:@@photobooth.server:Máy chủ` },
        { key: 'serverAddress', label: $localize`:@@photobooth.serverAddress2:Địa chỉ máy chủ` },
    ];
    readonly timerFields = [
        { key: 'previewSeconds', label: $localize`:@@photobooth.preview:Xem trước` },
        { key: 'selectScreenSeconds', label: $localize`:@@photobooth.selectionScreen:Màn hình chọn` },
        { key: 'selectPhotoSeconds', label: $localize`:@@photobooth.photoSelection:Chọn ảnh` },
        { key: 'paymentWaitSeconds', label: $localize`:@@photobooth.awaitingPayment:Chờ thanh toán` },
        { key: 'errorScreenSeconds', label: $localize`:@@photobooth.errorScreen:Màn hình lỗi` },
        { key: 'selectFilterSeconds', label: $localize`:@@photobooth.filterSelection2:Chọn bộ lọc` },
        { key: 'paymentMethodSeconds', label: $localize`:@@photobooth.paymentMethod2:Phương thức thanh toán` },
        { key: 'unitPricePaymentSeconds', label: $localize`:@@photobooth.unitPricePayment:Thanh toán đơn giá` },
        { key: 'selectVoucherSeconds', label: $localize`:@@photobooth.discountCodeSelection:Chọn mã giảm giá` },
        { key: 'printWaitSeconds', label: $localize`:@@photobooth.waitingForPrint:Chờ in` },
    ];
    readonly captureFields: { key: string; label: string; suffix?: string }[] = [
        { key: 'totalShots', label: $localize`:@@photobooth.totalShots2:Tổng số lượt chụp` },
        { key: 'autoCaptureCountdown', label: $localize`:@@photobooth.autoCaptureCountdown:Đếm ngược chụp tự động`, suffix: $localize`:@@photobooth.seconds:giây` },
        { key: 'shotsFor4Cut', label: $localize`:@@photobooth.photosTaken4cut:Số ảnh chụp (4 cut)` },
        { key: 'shotsFor8Cut', label: $localize`:@@photobooth.photosTaken8cut:Số ảnh chụp (8 cut)` },
        { key: 'maxThumbnails', label: $localize`:@@photobooth.maxThumbnails2:Số ảnh thu nhỏ tối đa` },
        { key: 'evfGcIntervalSeconds', label: $localize`:@@photobooth.evfGcInterval2:Chu kỳ EVF GC`, suffix: $localize`:@@photobooth.seconds:giây` },
        { key: 'evfOffMs', label: $localize`:@@photobooth.evfOffInterval:Khoảng tắt EVF`, suffix: 'ms' },
    ];
    readonly audioToggles = [
        { key: 'voiceGuide', label: $localize`:@@photobooth.voiceGuide2:Hướng dẫn giọng` },
        { key: 'backgroundMusic', label: $localize`:@@photobooth.backgroundMusic:Nhạc nền` },
        { key: 'printBackgroundMusic', label: $localize`:@@photobooth.printingBackgroundMusic:Nhạc nền khi in` },
    ];

    branchGroups = computed<BranchGroup[]>(() => {
        const groups = this.branches()
            .map((branch) => ({
                branch,
                booths: this.booths().filter((b) => b.branchCode === branch.branchCode),
            }))
            // Chi nhánh không có booth không ảnh hưởng ô "tất cả" và không cần hiển thị
            .filter((g) => g.booths.length > 0);

        // Booth có chi nhánh không nằm trong danh sách: vẫn phải chọn được, nếu không ô "tất cả" không bao giờ bật
        const known = new Set(this.branches().map((b) => b.branchCode));
        const orphans = this.booths().filter((b) => !known.has(b.branchCode));
        if (orphans.length) {
            groups.push({
                branch: { branchCode: '', branchName: $localize`:@@photobooth.noBranch:Chưa có chi nhánh` } as BranchOptionDto,
                booths: orphans,
            });
        }
        return groups;
    });

    formGroup = new FormGroup({
        boothIds: new FormControl<string[]>([], { nonNullable: true }),
        camera: new FormGroup({
            ae: new FormControl('', { nonNullable: true }),
            iso: new FormControl('', { nonNullable: true }),
            tv: new FormControl('', { nonNullable: true }),
            av: new FormControl('', { nonNullable: true }),
            exposure: new FormControl('', { nonNullable: true }),
            wb: new FormControl('', { nonNullable: true }),
            metering: new FormControl('', { nonNullable: true }),
            quality: new FormControl('', { nonNullable: true }),
            flash: new FormControl('', { nonNullable: true }),
            afMode: new FormControl('', { nonNullable: true }),
            pictureStyle: new FormControl('', { nonNullable: true }),
            driveMode: new FormControl('', { nonNullable: true }),
        }),
        printer: new FormGroup({
            colorCorrection: new FormControl(false, { nonNullable: true }),
            autoRotate: new FormControl(false, { nonNullable: true }),
            borderless: new FormControl(false, { nonNullable: true }),
            halfCut: new FormControl(false, { nonNullable: true }),
            printerDriverName: new FormControl('', { nonNullable: true }),
        }),
        system: new FormGroup({
            default: new FormGroup({
                language: new FormControl('', { nonNullable: true }),
                country: new FormControl('', { nonNullable: true }),
                runMode: new FormControl('', { nonNullable: true }),
                server: new FormControl('', { nonNullable: true }),
                serverAddress: new FormControl('', { nonNullable: true }),
            }),
            timer: new FormGroup({
                previewSeconds: new FormControl(0, { nonNullable: true }),
                selectScreenSeconds: new FormControl(0, { nonNullable: true }),
                selectPhotoSeconds: new FormControl(0, { nonNullable: true }),
                paymentWaitSeconds: new FormControl(0, { nonNullable: true }),
                errorScreenSeconds: new FormControl(0, { nonNullable: true }),
                selectFilterSeconds: new FormControl(0, { nonNullable: true }),
                paymentMethodSeconds: new FormControl(0, { nonNullable: true }),
                unitPricePaymentSeconds: new FormControl(0, { nonNullable: true }),
                selectVoucherSeconds: new FormControl(0, { nonNullable: true }),
                printWaitSeconds: new FormControl(0, { nonNullable: true }),
            }),
            capture: new FormGroup({
                totalShots: new FormControl(0, { nonNullable: true }),
                autoCaptureCountdown: new FormControl(0, { nonNullable: true }),
                shotsFor4Cut: new FormControl(0, { nonNullable: true }),
                shotsFor8Cut: new FormControl(0, { nonNullable: true }),
                maxThumbnails: new FormControl(0, { nonNullable: true }),
                evfGcIntervalSeconds: new FormControl(0, { nonNullable: true }),
                evfOffMs: new FormControl(0, { nonNullable: true }),
            }),
            audio: new FormGroup({
                voiceGuide: new FormControl(false, { nonNullable: true }),
                backgroundMusic: new FormControl(false, { nonNullable: true }),
                volume: new FormControl(0, { nonNullable: true }),
                printBackgroundMusic: new FormControl(false, { nonNullable: true }),
            }),
        }),
    });

    ngOnInit(): void {
        forkJoin({
            branches: this._branchService.fetchOptions(),
            booths: this._boothService.fetchOption(),
        })
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe({
                next: ({ branches, booths }) => {
                    this.branches.set(branches);
                    this.booths.set(booths);
                },
                error: (err) => console.error('Error loading branch/booth options', err),
            });
    }

    // ===== Chọn booth: một nguồn duy nhất là selectedBoothIds (đồng bộ sang formGroup.boothIds) =====

    expandLabel(group: BranchGroup): string {
        const name = group.branch.branchName;
        return this.isExpanded(group)
            ? $localize`:@@photobooth.collapse:Thu gọn ${name}:name:`
            : $localize`:@@photobooth.expand:Mở rộng ${name}:name:`;
    }

    private readonly selectedSet = computed(() => new Set(this.selectedBoothIds()));

    /** Toàn bộ boothId có thể chọn (mọi chi nhánh). */
    readonly allBoothIds = computed<string[]>(() => this.booths().map((b) => b.boothId));

    /** "Tất cả" chỉ bật khi MỌI booth đều được chọn. */
    readonly isAllChecked = computed<boolean>(() => {
        const all = this.allBoothIds();
        const selected = this.selectedSet();
        return all.length > 0 && all.every((id) => selected.has(id));
    });

    /** Chọn một phần: có ít nhất 1 booth được chọn nhưng chưa phải tất cả. */
    readonly isAllIndeterminate = computed<boolean>(() => {
        const selected = this.selectedSet();
        return !this.isAllChecked() && this.allBoothIds().some((id) => selected.has(id));
    });

    isBoothChecked(boothId: string): boolean {
        return this.selectedSet().has(boothId);
    }

    isBranchChecked(group: BranchGroup): boolean {
        return group.booths.length > 0 && group.booths.every((b) => this.isBoothChecked(b.boothId));
    }

    isBranchIndeterminate(group: BranchGroup): boolean {
        const checkedCount = group.booths.filter((b) => this.isBoothChecked(b.boothId)).length;
        return checkedCount > 0 && checkedCount < group.booths.length;
    }

    toggleBooth(boothId: string, checked: boolean): void {
        this.setSelected(checked ? [...this.selectedBoothIds(), boothId] : this.selectedBoothIds().filter((id) => id !== boothId));
    }

    toggleBranch(group: BranchGroup, checked: boolean): void {
        const branchBoothIds = new Set(group.booths.map((b) => b.boothId));
        const current = this.selectedBoothIds();
        this.setSelected(checked ? [...current, ...branchBoothIds] : current.filter((id) => !branchBoothIds.has(id)));
    }

    toggleAll(checked: boolean): void {
        this.setSelected(checked ? this.allBoothIds() : []);
    }

    selectedCount(group: BranchGroup): number {
        return group.booths.filter((b) => this.isBoothChecked(b.boothId)).length;
    }

    /** Đang tìm kiếm thì mở hết nhóm khớp; không thì theo người dùng thu gọn/mở rộng. */
    isExpanded(group: BranchGroup): boolean {
        return !!this.search().trim() || this.expanded().has(group.branch.branchCode);
    }

    toggleExpanded(group: BranchGroup): void {
        const next = new Set(this.expanded());
        const code = group.branch.branchCode;
        next.has(code) ? next.delete(code) : next.add(code);
        this.expanded.set(next);
    }

    private normalize(value: string | null | undefined): string {
        return (value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().trim();
    }

    private setSelected(ids: string[]): void {
        const next = Array.from(new Set(ids));
        this.selectedBoothIds.set(next);
        this.formGroup.controls.boothIds.setValue(next);
    }

    /**
     * Backend tách 2 bước: POST /api/Setting tạo bản cấu hình (không nhận boothIds),
     * rồi POST /api/Setting/{id}/push gán cho booth và đẩy ngay qua WebSocket.
     */
    submit(): void {
        const boothIds = this.selectedBoothIds();
        if (!boothIds.length || this.saving()) return;
        const { camera, printer, system } = this.formGroup.getRawValue();

        this.saving.set(true);
        this._service.createSetting({ camera, printer, system })
            .pipe(
                switchMap((created) => this._service.push(created.settingId, boothIds)),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe({
                next: (result) => {
                    this.saving.set(false);
                    this._notification.notify({
                        type: DNotificationType.Success,
                        title: $localize`:@@shared.label.notif:Thông báo`,
                        message: $localize`:@@photobooth.configurationSavedAndPushedToBooths:Đã lưu cấu hình #${result.settingId}:settingId: và đẩy xuống ${result.boothIds?.length ?? boothIds.length}:count: booth.`,
                    });
                },
                // Lỗi HTTP đã được response interceptor hiển thị.
                error: () => this.saving.set(false),
            });
    }
}