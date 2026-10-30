import { Component, DestroyRef, inject, OnInit, signal } from "@angular/core";
import { FormControl, FormGroup, ReactiveFormsModule } from "@angular/forms";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";
import { MatSlideToggleModule } from "@angular/material/slide-toggle";
import { MatButtonModule } from "@angular/material/button";
import { MatIconModule } from "@angular/material/icon";
import { MatDatepickerModule } from "@angular/material/datepicker";
import { MatNativeDateModule } from "@angular/material/core";
import { MatCheckboxModule } from "@angular/material/checkbox";
import { MatExpansionModule } from "@angular/material/expansion";
import { CommonModule } from "@angular/common";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { computed } from "@angular/core";
import { forkJoin } from "rxjs";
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
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        MatSlideToggleModule,
        MatButtonModule,
        MatIconModule,
        MatDatepickerModule,
        MatNativeDateModule,
        MatCheckboxModule,
        MatExpansionModule,
        CommonModule,
    ],
    template: `
        <section class="flex flex-col gap-4 p-2 !pt-1 sm:p-4">
            <h2 class="text-xl font-medium text-[var(--mat-sys-primary)]">Cấu hình Booth</h2>

            <form [formGroup]="formGroup" class="flex flex-col gap-4">
                <mat-accordion multi class="flex flex-col gap-3">
                <mat-expansion-panel [expanded]="true">
                    <mat-expansion-panel-header>
                        <mat-panel-title>Áp dụng cho</mat-panel-title>
                    </mat-expansion-panel-header>

                    <mat-form-field class="mb-3">
                        <mat-label>Giờ áp dụng</mat-label>
                        <input matInput type="time" formControlName="settingTime" />
                    </mat-form-field>

                    <mat-checkbox
                        [checked]="isAllChecked()"
                        [indeterminate]="isAllIndeterminate()"
                        (change)="toggleAll($event.checked)">
                        <strong>Áp dụng cho tất cả Booth</strong>
                    </mat-checkbox>

                    <div class="flex flex-col gap-3">
                        <div *ngFor="let group of branchGroups()" class="flex flex-col gap-1">
                            <mat-checkbox
                                [checked]="isBranchChecked(group)"
                                [indeterminate]="isBranchIndeterminate(group)"
                                (change)="toggleBranch(group, $event.checked)">
                                {{ group.branch.branchName }}
                            </mat-checkbox>

                            <div class="pl-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1">
                                <mat-checkbox
                                    *ngFor="let booth of group.booths"
                                    [checked]="isBoothChecked(booth.boothId)"
                                    (change)="toggleBooth(booth.boothId, $event.checked)">
                                    {{ booth.boothName }}
                                </mat-checkbox>
                            </div>
                        </div>
                    </div>
                </mat-expansion-panel>

                <mat-expansion-panel>
                    <mat-expansion-panel-header>
                        <mat-panel-title>Máy ảnh</mat-panel-title>
                    </mat-expansion-panel-header>

                    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4" formGroupName="camera">
                        <mat-form-field>
                            <mat-label>AE</mat-label>
                            <input matInput formControlName="ae" />
                        </mat-form-field>

                        <mat-form-field>
                            <mat-label>ISO</mat-label>
                            <input matInput formControlName="iso" />
                        </mat-form-field>

                        <mat-form-field>
                            <mat-label>Tv (tốc độ màn trập)</mat-label>
                            <input matInput formControlName="tv" />
                        </mat-form-field>

                        <mat-form-field>
                            <mat-label>Av (khẩu độ)</mat-label>
                            <input matInput formControlName="av" />
                        </mat-form-field>

                        <mat-form-field>
                            <mat-label>Exposure</mat-label>
                            <input matInput formControlName="exposure" />
                        </mat-form-field>

                        <mat-form-field>
                            <mat-label>WB (cân bằng trắng)</mat-label>
                            <input matInput formControlName="wb" />
                        </mat-form-field>

                        <mat-form-field>
                            <mat-label>Metering</mat-label>
                            <input matInput formControlName="metering" />
                        </mat-form-field>

                        <mat-form-field>
                            <mat-label>Quality</mat-label>
                            <input matInput formControlName="quality" />
                        </mat-form-field>

                        <mat-form-field>
                            <mat-label>Flash</mat-label>
                            <input matInput formControlName="flash" />
                        </mat-form-field>

                        <mat-form-field>
                            <mat-label>AF Mode</mat-label>
                            <input matInput formControlName="afMode" />
                        </mat-form-field>

                        <mat-form-field>
                            <mat-label>Picture Style</mat-label>
                            <input matInput formControlName="pictureStyle" />
                        </mat-form-field>

                        <mat-form-field>
                            <mat-label>Drive Mode</mat-label>
                            <input matInput formControlName="driveMode" />
                        </mat-form-field>
                    </div>
                </mat-expansion-panel>

                <mat-expansion-panel>
                    <mat-expansion-panel-header>
                        <mat-panel-title>Máy in</mat-panel-title>
                    </mat-expansion-panel-header>

                    <div class="flex flex-col gap-3" formGroupName="printer">
                        <mat-form-field>
                            <mat-label>Tên driver máy in</mat-label>
                            <input matInput formControlName="printerDriverName" />
                        </mat-form-field>

                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <mat-slide-toggle formControlName="colorCorrection">Hiệu chỉnh màu</mat-slide-toggle>
                            <mat-slide-toggle formControlName="autoRotate">Tự động xoay</mat-slide-toggle>
                            <mat-slide-toggle formControlName="borderless">In không viền</mat-slide-toggle>
                            <mat-slide-toggle formControlName="halfCut">Cắt nửa</mat-slide-toggle>
                        </div>
                    </div>
                </mat-expansion-panel>

                <mat-expansion-panel formGroupName="system">
                    <mat-expansion-panel-header>
                        <mat-panel-title>Hệ thống</mat-panel-title>
                    </mat-expansion-panel-header>

                    <div formGroupName="default" class="flex flex-col gap-2 mb-4">
                        <span class="text-sm font-medium text-[var(--mat-sys-outline)]">Cài đặt mặc định</span>
                        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4">
                            <mat-form-field>
                                <mat-label>Ngôn ngữ</mat-label>
                                <input matInput formControlName="language" />
                            </mat-form-field>

                            <mat-form-field>
                                <mat-label>Quốc gia</mat-label>
                                <input matInput formControlName="country" />
                            </mat-form-field>

                            <mat-form-field>
                                <mat-label>Chế độ chạy</mat-label>
                                <input matInput formControlName="runMode" />
                            </mat-form-field>

                            <mat-form-field>
                                <mat-label>Máy chủ</mat-label>
                                <input matInput formControlName="server" />
                            </mat-form-field>

                            <mat-form-field>
                                <mat-label>Địa chỉ máy chủ</mat-label>
                                <input matInput formControlName="serverAddress" />
                            </mat-form-field>
                        </div>
                    </div>

                    <div formGroupName="timer" class="flex flex-col gap-2 mb-4">
                        <span class="text-sm font-medium text-[var(--mat-sys-outline)]">Cài đặt bộ hẹn giờ (giây)</span>
                        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4">
                            <mat-form-field>
                                <mat-label>Xem trước</mat-label>
                                <input matInput type="number" formControlName="previewSeconds" />
                            </mat-form-field>

                            <mat-form-field>
                                <mat-label>Màn hình chọn</mat-label>
                                <input matInput type="number" formControlName="selectScreenSeconds" />
                            </mat-form-field>

                            <mat-form-field>
                                <mat-label>Ảnh lựa chọn</mat-label>
                                <input matInput type="number" formControlName="selectPhotoSeconds" />
                            </mat-form-field>

                            <mat-form-field>
                                <mat-label>Chờ thanh toán</mat-label>
                                <input matInput type="number" formControlName="paymentWaitSeconds" />
                            </mat-form-field>

                            <mat-form-field>
                                <mat-label>Màn hình lỗi</mat-label>
                                <input matInput type="number" formControlName="errorScreenSeconds" />
                            </mat-form-field>

                            <mat-form-field>
                                <mat-label>Chọn bộ lọc</mat-label>
                                <input matInput type="number" formControlName="selectFilterSeconds" />
                            </mat-form-field>

                            <mat-form-field>
                                <mat-label>Phương thức thanh toán</mat-label>
                                <input matInput type="number" formControlName="paymentMethodSeconds" />
                            </mat-form-field>

                            <mat-form-field>
                                <mat-label>Thanh toán đơn giá</mat-label>
                                <input matInput type="number" formControlName="unitPricePaymentSeconds" />
                            </mat-form-field>

                            <mat-form-field>
                                <mat-label>Chọn mã giảm giá</mat-label>
                                <input matInput type="number" formControlName="selectVoucherSeconds" />
                            </mat-form-field>

                            <mat-form-field>
                                <mat-label>Chờ in</mat-label>
                                <input matInput type="number" formControlName="printWaitSeconds" />
                            </mat-form-field>
                        </div>
                    </div>

                    <div formGroupName="capture" class="flex flex-col gap-2 mb-4">
                        <span class="text-sm font-medium text-[var(--mat-sys-outline)]">Cài đặt chụp ảnh</span>
                        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4">
                            <mat-form-field>
                                <mat-label>Tổng số lượt chụp</mat-label>
                                <input matInput type="number" formControlName="totalShots" />
                            </mat-form-field>

                            <mat-form-field>
                                <mat-label>Đếm ngược chụp tự động</mat-label>
                                <input matInput type="number" formControlName="autoCaptureCountdown" />
                            </mat-form-field>

                            <mat-form-field>
                                <mat-label>Số ảnh chụp đối với 4 cut</mat-label>
                                <input matInput type="number" formControlName="shotsFor4Cut" />
                            </mat-form-field>

                            <mat-form-field>
                                <mat-label>Số ảnh chụp đối với 8 cut</mat-label>
                                <input matInput type="number" formControlName="shotsFor8Cut" />
                            </mat-form-field>

                            <mat-form-field>
                                <mat-label>Số ảnh thu nhỏ tối đa</mat-label>
                                <input matInput type="number" formControlName="maxThumbnails" />
                            </mat-form-field>

                            <mat-form-field>
                                <mat-label>Khoảng thời gian EVF GC</mat-label>
                                <input matInput type="number" formControlName="evfGcIntervalSeconds" />
                            </mat-form-field>

                            <mat-form-field>
                                <mat-label>Khoảng tắt EVF (ms)</mat-label>
                                <input matInput type="number" formControlName="evfOffMs" />
                            </mat-form-field>
                        </div>
                    </div>

                    <div formGroupName="audio" class="flex flex-col gap-2">
                        <span class="text-sm font-medium text-[var(--mat-sys-outline)]">Cài đặt âm thanh</span>

                        <mat-form-field>
                            <mat-label>Âm lượng</mat-label>
                            <input matInput type="number" formControlName="volume" />
                        </mat-form-field>

                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <mat-slide-toggle formControlName="voiceGuide">Hướng dẫn giọng</mat-slide-toggle>
                            <mat-slide-toggle formControlName="backgroundMusic">Nhạc nền</mat-slide-toggle>
                            <mat-slide-toggle formControlName="printBackgroundMusic">Nhạc nền in</mat-slide-toggle>
                        </div>
                    </div>
                </mat-expansion-panel>
                </mat-accordion>

                <div class="flex justify-end">
                    <button mat-flat-button (click)="submit()" type="button">
                        <mat-icon>save</mat-icon>
                        <span>Lưu cấu hình</span>
                    </button>
                </div>
            </form>
        </section>
    `,
    styles: `
        :host {
            @apply block;
        }

        mat-form-field {
            width: 100%;
        }
    `,
})
export class SettingTable implements OnInit {
    private readonly _service = inject(PhototakSettingService);
    private readonly _boothService = inject(PhototakBoothService);
    private readonly _branchService = inject(PhototakBranchService);
    private readonly _destroyRef = inject(DestroyRef);

    private branches = signal<BranchOptionDto[]>([]);
    private booths = signal<BoothOptionsDto[]>([]);
    private selectedBoothIds = signal<string[]>([]);

    branchGroups = computed<BranchGroup[]>(() =>
        this.branches().map((branch) => ({
            branch,
            booths: this.booths().filter((b) => b.branchCode === branch.branchCode),
        }))
    );

    formGroup = new FormGroup({
        boothIds: new FormControl<string[]>([], { nonNullable: true }),
        settingTime: new FormControl('', { nonNullable: true }),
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

    isBoothChecked(boothId: string): boolean {
        return this.selectedBoothIds().includes(boothId);
    }

    isBranchChecked(group: BranchGroup): boolean {
        return group.booths.length > 0 && group.booths.every((b) => this.isBoothChecked(b.boothId));
    }

    isBranchIndeterminate(group: BranchGroup): boolean {
        const checkedCount = group.booths.filter((b) => this.isBoothChecked(b.boothId)).length;
        return checkedCount > 0 && checkedCount < group.booths.length;
    }

    toggleBranch(group: BranchGroup, checked: boolean): void {
        const branchBoothIds = group.booths.map((b) => b.boothId);
        const current = this.selectedBoothIds();
        const next = checked
            ? Array.from(new Set([...current, ...branchBoothIds]))
            : current.filter((id) => !branchBoothIds.includes(id));
        this.selectedBoothIds.set(next);
        this.formGroup.controls.boothIds.setValue(next);
    }

    isBranchAllSelected(branchCode: string): boolean {
        const boothsOfBranch = this.booths().filter(b => b.branchCode === branchCode).map(b => b.boothId);
        const selected = this.formGroup.controls.boothIds.value;
        return boothsOfBranch.length > 0 && boothsOfBranch.every(id => selected.includes(id));
    }

    toggleBranchSelectAll(branchCode: string, checked: boolean): void {
        const boothsOfBranch = this.booths().filter(b => b.branchCode === branchCode).map(b => b.boothId);
        const current = this.formGroup.controls.boothIds.value;

        const next = checked
            ? Array.from(new Set([...current, ...boothsOfBranch]))   // gộp thêm, tránh trùng
            : current.filter(id => !boothsOfBranch.includes(id));     // bỏ hết booth của branch này

        this.formGroup.controls.boothIds.setValue(next);
    }

    isBoothSelected(boothId: string): boolean {
        return this.formGroup.controls.boothIds.value.includes(boothId);
    }

    toggleBooth(boothId: string, checked: boolean): void {
        const current = this.formGroup.controls.boothIds.value;
        const next = checked
            ? [...current, boothId]
            : current.filter(id => id !== boothId);
        this.formGroup.controls.boothIds.setValue(next);
    }

    // Toàn bộ boothId hiện có (tất cả chi nhánh)
    allBoothIds = computed<string[]>(() =>
        this.booths().map(b => b.boothId)
    );

    // Có đang chọn hết tất cả booth không (dùng để hiển thị trạng thái checked của nút tổng)
    isAllSelected = computed<boolean>(() => {
        const all = this.allBoothIds();
        const selected = this.formGroup.controls.boothIds.value;
        return all.length > 0 && all.every(id => selected.includes(id));
    });

    // Có đang chọn 1 phần (để hiện trạng thái indeterminate nếu bạn dùng mat-checkbox)
    isSomeSelected = computed<boolean>(() => {
        const selected = this.formGroup.controls.boothIds.value;
        return selected.length > 0 && !this.isAllSelected();
    });

    toggleSelectAll(checked: boolean): void {
        this.formGroup.controls.boothIds.setValue(checked ? this.allBoothIds() : []);
    }

    isAllChecked(): boolean {
        return this.branchGroups().every(group => this.isBranchChecked(group));
    }

    isAllIndeterminate(): boolean {
        const groups = this.branchGroups();
        const anyChecked = groups.some(group => this.isBranchChecked(group) || this.isBranchIndeterminate(group));
        return anyChecked && !this.isAllChecked();
    }

    toggleAll(checked: boolean): void {
        this.branchGroups().forEach(group => this.toggleBranch(group, checked));
    }

    submit(): void {
        const { settingTime, camera, printer, system } = this.formGroup.getRawValue();

        const body = {
            camera,
            printer,
            system,
            boothIds: this.selectedBoothIds(),
            settingTime, // "HH:mm" - giờ trong ngày booth sẽ gọi API để lấy setting này
        };

        this._service.createSetting(body)
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe({
                next: () => console.log('Đã lưu cấu hình'),
                error: (err) => console.error('Error saving setting', err),
            });
    }
}