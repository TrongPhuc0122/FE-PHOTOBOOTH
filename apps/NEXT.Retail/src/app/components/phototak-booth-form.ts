import { Component, inject } from "@angular/core";
import { PhototakBoothService } from "../services/phototak-booth.service";
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from "@angular/material/dialog";
import { FormControl, FormGroup, Validators, ReactiveFormsModule } from "@angular/forms";
import { IOption } from "@next.client/shared";
import { Booth } from "../models/phototak/booth";
import { MatButtonModule } from "@angular/material/button";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { ValidationMessages } from "@next/d-mat-component";
import { MatSelectModule } from "@angular/material/select";
import { PhototakBranchService } from "../services/phototak-branch.service";
import { signal } from "@angular/core";
import { map } from "rxjs";

@Component({
    selector: 'phototak-booth-form',
    imports: [
        MatDialogModule,
        MatButtonModule,
        MatFormFieldModule,
        MatInputModule,
        MatIconModule,
        MatSelectModule,
        ReactiveFormsModule,
        ValidationMessages,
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
            <mat-label i18n="@@photobooth.branch">Chi nhánh</mat-label>
            <mat-select formControlName="branchCode">
                @for (option of branchOptions(); track option.value) {
                    <mat-option [value]="option">{{ option.text }}</mat-option>
                }
            </mat-select>
            <mat-error d-validation-messages i18n-label="@@photobooth.branch" label="Chi nhánh"></mat-error>
        </mat-form-field>

        <mat-form-field>
          <mat-label i18n="@@photobooth.boothName">Tên booth</mat-label>
          <input matInput formControlName="boothName" />
          <mat-error
            d-validation-messages
            i18n-label="@@photobooth.boothName" label="Tên booth"
          ></mat-error>
        </mat-form-field>

        <mat-form-field>
          <mat-label i18n="@@photobooth.ipAddress">Địa chỉ IP</mat-label>
          <input matInput formControlName="boothIp" />
          <mat-error
            d-validation-messages
            i18n-label="@@photobooth.ipAddress" label="Địa chỉ IP"
          ></mat-error>
        </mat-form-field>

        <mat-form-field>
          <mat-label i18n="@@photobooth.manufacturer">Hãng</mat-label>
          <input matInput formControlName="brand" />
          <mat-error
            d-validation-messages
            i18n-label="@@photobooth.manufacturer" label="Hãng"
          ></mat-error>
        </mat-form-field>

        <mat-form-field>
          <mat-label i18n="@@photobooth.createdBy">Người tạo</mat-label>
          <input matInput formControlName="creator" />
          <mat-error
            d-validation-messages
            i18n-label="@@photobooth.createdBy" label="Người tạo"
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
export class PhototakBoothForm {
    private _service = inject(PhototakBoothService);
    private _matDialogRef = inject(MatDialogRef<PhototakBoothForm>);
    private _branchService = inject(PhototakBranchService);
    readonly branchOptions = signal<IOption[]>([]);
    readonly sourceValue: Booth | null;

    get isEditing(){
        return !!this.sourceValue;
    }

    get title() {
      return this.isEditing ? $localize`:@@photobooth.editBooth:Chỉnh sửa booth` : $localize`:@@photobooth.addBooth:Thêm booth`;
    }

    formGroup = new FormGroup({
        branchCode: new FormControl<IOption | null>(null, Validators.required),
        boothName: new FormControl('', {
            validators: [Validators.required],
            nonNullable: true,
        }),
        boothIp: new FormControl('', {
            validators: [Validators.required],
            nonNullable: true,
        }),
        brand: new FormControl('', {
            validators: [Validators.required],
            nonNullable: true,
        }),
        creator: new FormControl(''),
    });

    constructor(){
        this._branchService.fetchOptions()
            .pipe(map(items => items.map(i => ({ text: i.branchName, value: i.branchCode }))))
            .subscribe(options => this.branchOptions.set(options));

        const source = inject(MAT_DIALOG_DATA) as Booth | undefined;
        this.sourceValue = source || null;
        if (source) this.setFormValue(source);
    }

    submit(): void{
        if(this.formGroup.invalid) return this.formGroup.markAllAsTouched();

        const formValue = this.formGroup.getRawValue();

        const requestBody = {
            branchCode: formValue.branchCode?.value,
            boothName: formValue.boothName,
            boothIp: formValue.boothIp,
            brand: formValue.brand,
            creator: formValue.creator ?? undefined,
        };

        const respone$ = this.isEditing
            ? this._service.updateBooth(this.sourceValue!.infor.boothId, requestBody)
            : this._service.createBooth(requestBody);

        respone$.subscribe((respone) => this._matDialogRef.close(respone));
    }

    private setFormValue(source: Booth): void{
        this.formGroup.setValue({
            branchCode: { text: source.branchName, value: source.branchCode },
            boothName: source.infor.boothName,
            boothIp: source.boothIp,
            brand: source.brand,
            creator: source.creator
        });
    }
}
