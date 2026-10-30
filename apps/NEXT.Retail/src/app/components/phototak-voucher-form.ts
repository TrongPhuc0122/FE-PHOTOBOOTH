import { Component, inject, signal } from "@angular/core";
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from "@angular/forms";
import { MatButtonModule } from "@angular/material/button";
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from "@angular/material/dialog";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatSelectModule } from "@angular/material/select";
import { SelectSearchComponent, ValidationMessages } from "@next/d-mat-component";
import { PhototakVoucherService } from "../services/phototak-voucher";
import { SelectOptions } from "../utils/select-options";
import { PhototakBranchService } from "../services/phototak-branch.service";
import { IOption } from "@next.client/shared";
import { Voucher } from "../models/phototak/voucher";
import { map } from "rxjs";

@Component({
    selector: 'phototak-voucher-form',
    imports: [
        MatDialogModule,
        MatButtonModule,
        MatFormFieldModule,
        MatIconModule,
        MatInputModule,
        MatSelectModule,
        ReactiveFormsModule,
        SelectSearchComponent,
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
                <mat-form-field>
                    <mat-label>Chi nhánh</mat-label>
                    <mat-select formControlName="branchCode">
                        @for (option of branchOptions(); track option.value) {
                            <mat-option [value]="option">{{ option.text }}</mat-option>
                        }
                    </mat-select>
                    <mat-error d-validation-messages label="Chi nhánh"></mat-error>
                </mat-form-field>

                <mat-form-field>
                    <mat-label>Mã voucher</mat-label>
                    <input matInput formControlName="voucherCode" />
                    <mat-error
                        d-validation-messages
                        label="Mã voucher"
                    ></mat-error>
                </mat-form-field>

                <mat-form-field>
                    <mat-label>Giảm giá</mat-label>
                    <input matInput formControlName="discountPercent" />
                    <mat-error
                        d-validation-messages
                        label="Giảm giá"
                    ></mat-error>
                </mat-form-field>

                <mat-form-field>
                    <mat-label>Mục đích</mat-label>
                    <input matInput formControlName="purpose" />
                    <mat-error
                        d-validation-messages
                        label="Mục đích"
                    ></mat-error>
                </mat-form-field>

                <mat-form-field>
                    <mat-label>Ngày bắt đầu</mat-label>
                    <input matInput formControlName="startDate" />
                    <mat-error
                        d-validation-messages
                        label="Ngày bắt đầu"
                    ></mat-error>
                </mat-form-field>

                <mat-form-field>
                    <mat-label>Ngày kết thúc</mat-label>
                    <input matInput formControlName="endDate" />
                    <mat-error
                        d-validation-messages
                        label="Ngày kết thúc"
                    ></mat-error>
                </mat-form-field>

                <mat-form-field>
                    <mat-label>Giới hạn</mat-label>
                    <input matInput formControlName="usageLimit" />
                    <mat-error
                        d-validation-messages
                        label="Giới hạn"
                    ></mat-error>
                </mat-form-field>

            </form>
        </mat-dialog-content>

        <mat-dialog-actions>
            <button mat-button mat-dialog-close>Đóng</button>

            <button
                mat-button
                cdkFocusInitial
                class="success"
                (click)="submit()"
            >
                <mat-icon>save</mat-icon>
                <span>Lưu</span>
            </button>
        </mat-dialog-actions>
    `,
})
export class PhototakVoucherForm {
    private _serivce = inject(PhototakVoucherService);
    private _matDialogRef = inject(MatDialogRef<PhototakVoucherForm>);
    readonly selectOptions = inject(SelectOptions);
    private _branchService = inject(PhototakBranchService);
    readonly branchOptions = signal<IOption[]>([]);
    readonly sourceValue: Voucher | null;

    get isEditing(){
        return !!this.sourceValue;
    }

    get title(){
        return this.isEditing ? 'Chỉnh sửa voucher' : 'Thêm voucher';
    }

    formGroup = new FormGroup({
        branchCode: new FormControl<IOption | null>(null),
        voucherCode: new FormControl('', {
            validators: [Validators.required],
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
        usageLimit: new FormControl<number | null>(null),
        usageCount: new FormControl<number>(0, {
            validators: [Validators.required],
            nonNullable: true
        }),
        creator: new FormControl('', {
            validators: [Validators.required],
            nonNullable: true
        }),
    });
    constructor(){
        this._branchService.fetchOptions()
            .pipe(map(items => items.map(i => ({ text: i.branchName, value: i.branchCode }))))
            .subscribe(options => this.branchOptions.set(options));

        const source = inject(MAT_DIALOG_DATA) as Voucher | undefined;
        this.sourceValue = source || null;
        if (source) this.setFormValue(source);
    }

    submit(): void{
        if(this.formGroup.invalid) return this.formGroup.markAllAsTouched();

        const formValue = this.formGroup.getRawValue();

        const requestBody = {
            branchCode: formValue.branchCode?.value,
            voucherCode: formValue.voucherCode,
            discountPercent: formValue.discountPercent,
            purpose: formValue.purpose,
            startDate: formValue.startDate,
            endDate: formValue.endDate ?? undefined,
            usageLimit: formValue.usageLimit ?? undefined,
            usageCount: formValue.usageCount,
            creator: formValue.creator
        };

        const respone$ = this.isEditing
            ? this._serivce.updateVoucher(this.sourceValue!.infor.voucherId, requestBody)
            : this._serivce.createVoucher(requestBody);

        respone$.subscribe((respone) => this._matDialogRef.close(respone));
    }
    private setFormValue(source: Voucher) : void{
        this.formGroup.setValue({
            branchCode: source.branchCode 
                ? { text: source.branchCode, value: source.branchCode}
                : null,
            voucherCode: source.infor.voucherCode,
            discountPercent: source.infor.discountPercent,
            purpose: source.purpose,
            startDate: source.startDate,
            endDate: source.endDate ?? null,
            usageLimit: source.usageLimit ?? null,
            usageCount: source.usageCount,
            creator: source.creator,
        })
    }
}
