import { Component, inject, signal } from "@angular/core";
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from "@angular/forms";
import { MatButtonModule } from "@angular/material/button";
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from "@angular/material/dialog";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatSelectModule } from "@angular/material/select";
import { MatRadioModule } from "@angular/material/radio";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { ValidationMessages } from "@next/d-mat-component";
import { PhototakVoucherService } from "../services/phototak-voucher";
import { PhototakBranchService } from "../services/phototak-branch.service";
import { IOption } from "@next.client/shared";
import { Voucher } from "../models/phototak/voucher";
import { map } from "rxjs";
import { VOUCHER_CODE_MAX_LENGTH, voucherCodeValidator } from "../utils/validators";
import { toDateTimeLocal, toServerDateInput } from '../utils/server-date';
import { AuthService } from "../services/auth.service";

@Component({
    selector: 'phototak-voucher-form',
    imports: [
        MatDialogModule,
        MatButtonModule,
        MatFormFieldModule,
        MatIconModule,
        MatInputModule,
        MatSelectModule,
        MatRadioModule,
        ReactiveFormsModule,
        ValidationMessages
    ],
    template: `
        <h2
            mat-dialog-title
            class="!text-xl !font-medium !text-[var(--mat-sys-primary)]"
            >
            {{ title }}
        </h2>

        <mat-dialog-content>
            <form
                class="flex flex-col gap-2"
                autocomplete="off"
                [formGroup]="formGroup"
            >
                <div class="flex flex-col gap-1">
                    <span i18n="@@photobooth.applyTo" class="text-sm font-medium">Áp dụng cho</span>
                    <mat-radio-group formControlName="branchScope" class="flex flex-wrap gap-x-4">
                        <mat-radio-button i18n="@@photobooth.allBranches" value="all">Tất cả chi nhánh</mat-radio-button>
                        <mat-radio-button i18n="@@photobooth.specificBranches" value="selected">Chi nhánh cụ thể</mat-radio-button>
                    </mat-radio-group>
                </div>

                @if (formGroup.controls.branchScope.value === 'selected') {
                    <mat-form-field>
                        <mat-label i18n="@@photobooth.branch">Chi nhánh</mat-label>
                        <mat-select formControlName="branchCodes" multiple>
                            <mat-select-trigger>{{ selectedBranchSummary() }}</mat-select-trigger>
                            @for (option of branchOptions(); track option.value) {
                                <mat-option [value]="option.value">
                                    {{ option.text }}
                                    <span class="text-xs text-[var(--mat-sys-outline)]"> · {{ option.value }}</span>
                                </mat-option>
                            }
                        </mat-select>
                        <mat-hint i18n="@@photobooth.branchesSelected">Đã chọn {{ formGroup.controls.branchCodes.value.length }} / {{ branchOptions().length }} chi nhánh</mat-hint>
                        <mat-error d-validation-messages i18n-label="@@photobooth.branch" label="Chi nhánh"></mat-error>
                    </mat-form-field>
                }

                <mat-form-field>
                    <mat-label i18n="@@photobooth.voucherCode">Mã voucher</mat-label>
                    <input
                        matInput
                        formControlName="voucherCode"
                        inputmode="numeric"
                        [attr.maxlength]="voucherCodeMaxLength"
                    />
                    <mat-hint i18n="@@photobooth.digitsOnlyUpToCharacters" align="end">Chỉ gồm chữ số, tối đa {{ voucherCodeMaxLength }} ký tự</mat-hint>
                    <mat-error
                        d-validation-messages
                        i18n-label="@@photobooth.voucherCode" label="Mã voucher"
                    ></mat-error>
                </mat-form-field>

                <mat-form-field>
                    <mat-label i18n="@@photobooth.discount">Giảm giá (%)</mat-label>
                    <input matInput type="number" min="0" max="100" formControlName="discountPercent" />
                    <mat-error
                        d-validation-messages
                        i18n-label="@@photobooth.discount2" label="Giảm giá"
                    ></mat-error>
                </mat-form-field>

                <mat-form-field>
                    <mat-label i18n="@@photobooth.purpose">Mục đích</mat-label>
                    <input matInput formControlName="purpose" />
                    <mat-error
                        d-validation-messages
                        i18n-label="@@photobooth.purpose" label="Mục đích"
                    ></mat-error>
                </mat-form-field>

                <mat-form-field>
                    <mat-label i18n="@@photobooth.startDate">Ngày bắt đầu</mat-label>
                    <input matInput type="datetime-local" formControlName="startDate" />
                    <mat-error
                        d-validation-messages
                        i18n-label="@@photobooth.startDate" label="Ngày bắt đầu"
                    ></mat-error>
                </mat-form-field>

                <mat-form-field>
                    <mat-label i18n="@@photobooth.endDate">Ngày kết thúc</mat-label>
                    <input matInput type="datetime-local" formControlName="endDate" />
                    <mat-error
                        d-validation-messages
                        i18n-label="@@photobooth.endDate" label="Ngày kết thúc"
                    ></mat-error>
                </mat-form-field>

                <mat-form-field>
                    <mat-label i18n="@@photobooth.limit">Giới hạn</mat-label>
                    <input matInput type="number" min="0" formControlName="usageLimit" />
                    <mat-error
                        d-validation-messages
                        i18n-label="@@photobooth.limit" label="Giới hạn"
                    ></mat-error>
                </mat-form-field>

            </form>
        </mat-dialog-content>

        <mat-dialog-actions>
            <button i18n="@@photobooth.close" mat-button mat-dialog-close>Đóng</button>

            <button
                mat-button
                cdkFocusInitial
                class="success"
                (click)="submit()"
            >
                <mat-icon>save</mat-icon>
                <span i18n="@@photobooth.save">Lưu</span>
            </button>
        </mat-dialog-actions>
    `,
})
export class PhototakVoucherForm {
    private _serivce = inject(PhototakVoucherService);
    private _matDialogRef = inject(MatDialogRef<PhototakVoucherForm>);
    private _branchService = inject(PhototakBranchService);
    readonly branchOptions = signal<IOption[]>([]);
    readonly sourceValue: Voucher | null;
    readonly voucherCodeMaxLength = VOUCHER_CODE_MAX_LENGTH;
    private readonly _auth = inject(AuthService);

    get isEditing(){
        return !!this.sourceValue;
    }

    get title(){
        return this.isEditing ? $localize`:@@photobooth.editVoucher:Chỉnh sửa voucher` : $localize`:@@photobooth.addVoucher:Thêm voucher`;
    }

    formGroup = new FormGroup({
        branchScope: new FormControl<'all' | 'selected'>('all', { nonNullable: true }),
        /** Bắt buộc ≥ 1 khi chọn "Chi nhánh cụ thể" (xem constructor). */
        branchCodes: new FormControl<string[]>([], { nonNullable: true }),
        voucherCode: new FormControl('', {
            validators: [
                Validators.required,
                Validators.maxLength(VOUCHER_CODE_MAX_LENGTH),
                voucherCodeValidator,
            ],
            nonNullable: true
        }),
        discountPercent: new FormControl<number>(0, {
            validators: [Validators.required, Validators.min(0), Validators.max(100)], 
            nonNullable: true
        }),
        purpose: new FormControl('', {
            validators: [Validators.required],  
            nonNullable: true
        }),
        startDate: new FormControl('', {
            validators: [Validators.required],
            nonNullable: true
        }),
        endDate: new FormControl<string | null>(null),
        usageLimit: new FormControl<number | null>(null, Validators.min(0)),
        creator: new FormControl('', {
            validators: [Validators.required],
            nonNullable: true
        }),
    });
    constructor(){
        this._branchService.fetchOptions()
            .pipe(map(items => items.map(i => ({ text: i.branchName, value: i.branchCode }))))
            .subscribe(options => this.branchOptions.set(options));

        // "Chi nhánh cụ thể" thì phải chọn ít nhất 1; "Tất cả" thì bỏ ràng buộc
        this.formGroup.controls.branchScope.valueChanges
            .pipe(takeUntilDestroyed())
            .subscribe((scope) => {
                const ctrl = this.formGroup.controls.branchCodes;
                ctrl.setValidators(scope === 'selected' ? [Validators.required] : []);
                ctrl.updateValueAndValidity();
            });

        const source = inject(MAT_DIALOG_DATA) as Voucher | undefined;
        this.sourceValue = source || null;
        if (source) this.setFormValue(source);
        else {
            // Form không có ô "Người tạo": lấy tên tài khoản đang đăng nhập
            this.formGroup.controls.creator.setValue(this.currentUserName());
        }
    }

    submit(): void{
        if(this.formGroup.invalid) return this.formGroup.markAllAsTouched();

        const formValue = this.formGroup.getRawValue();
        if (formValue.endDate && formValue.endDate < formValue.startDate) {
            this.formGroup.controls.endDate.setErrors({ min: true });
            return this.formGroup.markAllAsTouched();
        }

        const requestBody = {
            // Rỗng = áp dụng mọi chi nhánh
            branchCodes: formValue.branchScope === 'selected' ? formValue.branchCodes : [],
            voucherCode: formValue.voucherCode.trim(),
            discountPercent: Number(formValue.discountPercent),
            purpose: formValue.purpose,
            startDate: toServerDateInput(formValue.startDate)!, // required
            endDate: toServerDateInput(formValue.endDate),
            usageLimit: formValue.usageLimit ?? undefined,
            // usageCount do backend tự tăng, không gửi lên
            creator: formValue.creator
        };

        const respone$ = this.isEditing
            ? this._serivce.updateVoucher(this.sourceValue!.infor.voucherId, requestBody)
            : this._serivce.createVoucher(requestBody);

        respone$.subscribe((respone) => this._matDialogRef.close(respone));
    }
    /** Nhãn trên ô chọn: tối đa 2 tên chi nhánh, còn lại gom "+N". */
    selectedBranchSummary(): string {
        const codes = this.formGroup.controls.branchCodes.value;
        const names = codes.map((c) => this.branchOptions().find((o) => o.value === c)?.text ?? c);
        return names.length > 2 ? `${names.slice(0, 2).join(', ')} +${names.length - 2}` : names.join(', ');
    }

    private currentUserName(): string {
        const user = this._auth.user();
        return user?.fullName || user?.username || '';
    }

    private setFormValue(source: Voucher) : void{
        this.formGroup.setValue({
            branchScope: source.branches?.length ? 'selected' : 'all',
            branchCodes: source.branches?.map((b) => b.branchCode) ?? [],
            voucherCode: source.infor.voucherCode,
            discountPercent: source.infor.discountPercent,
            purpose: source.purpose,
            startDate: toDateTimeLocal(source.startDate),
            endDate: toDateTimeLocal(source.endDate) || null,
            usageLimit: source.usageLimit ?? null,
            // VoucherDto chưa trả creator: lấy người đang đăng nhập để form không bị invalid/crash
            creator: source.creator || this.currentUserName(),
        })
    }
}
