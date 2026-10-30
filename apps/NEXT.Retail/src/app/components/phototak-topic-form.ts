import { Component, inject, signal } from "@angular/core";
import { PhototakTopicService } from "../services/phototak-topic.service";
// module
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from "@angular/material/dialog";
import { MatButtonModule } from "@angular/material/button";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatSelectModule } from "@angular/material/select";
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from "@angular/forms";
import { SelectSearchComponent, ValidationMessages } from "@next/d-mat-component";
//
import { SelectOptions } from "../utils/select-options";
import { PhototakBranchService } from "../services/phototak-branch.service";
import { IOption, LayoutType } from "@next.client/shared";
import { Topic } from "../models/phototak/topic";
import { map } from "rxjs";
import { PhototakFrameService } from "../services/phototak-frame.service";


@Component({
    selector: 'phototak-topic-form',
    imports: [
        MatDialogModule,
        MatButtonModule,
        MatFormFieldModule,
        MatIconModule,
        MatInputModule,
        MatSelectModule,
        ReactiveFormsModule,
        SelectSearchComponent,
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
                    <mat-label>Chi nhánh</mat-label>
                    <mat-select formControlName="branchCode">
                        @for (option of branchOptions(); track option.value) {
                            <mat-option [value]="option">{{ option.text }}</mat-option>
                        }
                    </mat-select>
                    <mat-error d-validation-messages label="Chi nhánh"></mat-error>
                </mat-form-field>

                <mat-form-field>
                    <mat-label>Bố cục</mat-label>
                    <mat-select formControlName="layoutType">
                        <mat-option [value]="layout.FourCut">4 tấm (4-cut)</mat-option>
                        <mat-option [value]="layout.EightCut">8 tấm (8-cut)</mat-option>
                        <mat-option [value]="layout.MultiCut">Nhiều tấm (multi-cut)</mat-option>
                    </mat-select>
                    <mat-error
                        d-validation-messages
                        label="Bố cục"
                    ></mat-error>
                </mat-form-field>

                <mat-form-field>
                    <mat-label>Chủ đề</mat-label>
                    <input matInput formControlName="topicName" />
                    <mat-error
                        d-validation-messages
                        label="Chủ đề"
                    ></mat-error>
                </mat-form-field>

                <mat-form-field>
                    <mat-label>Frame</mat-label>
                    <mat-select formControlName="frameIds" multiple>
                        @for (option of frameOptions(); track option.value) {
                            <mat-option [value]="option.value">{{ option.text }}</mat-option>
                        }
                    </mat-select>
                    <mat-error d-validation-messages label="Frame"></mat-error>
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
export class PhototakTopicForm {
    private _service = inject(PhototakTopicService);
    private _matDialogRef = inject(MatDialogRef<PhototakTopicForm>);
    readonly selectOptions = inject(SelectOptions);
    private _branchService = inject(PhototakBranchService);
    readonly branchOptions = signal<IOption[]>([]);
    readonly sourceValue: Topic | null;
    readonly layout = LayoutType;
    private readonly _frameService = inject(PhototakFrameService);
    readonly frameOptions = signal<IOption[]>([]);

    get isEditing(){
        return !!this.sourceValue;
    }

    get title(){
        return this.isEditing ? 'Chỉnh sửa chủ đề' : 'Thêm chủ đề';
    }

    formGroup = new FormGroup({
        branchCode: new FormControl<IOption | null>(null),
        layoutType: new FormControl<number>(LayoutType.FourCut, {
            validators: [Validators.required],
            nonNullable: true,
        }),
        topicName: new FormControl('', {
            validators: [Validators.required],
            nonNullable: true
        }),
        frameIds: new FormControl<number[]>([], {
            validators: [Validators.required, Validators.minLength(1)],
            nonNullable: true,
        }),
    });

    constructor(){
        this._branchService.fetchOptions()
            .pipe(map(items => items.map(i => ({ text: i.branchName, value: i.branchCode }))))
            .subscribe(options => this.branchOptions.set(options));

        this._frameService.fetchOptions()
            .pipe(map(items => items.map(i => ({ text: i.frameName, value: i.frameId }))))
            .subscribe(options => this.frameOptions.set(options));
            
        const source = inject(MAT_DIALOG_DATA) as Topic | undefined;
        this.sourceValue = source || null;
        if (source) this.setFormValue(source);
    }

    submit(): void{
        if(this.formGroup.invalid) return this.formGroup.markAllAsTouched();

        const formValue = this.formGroup.getRawValue();

        const requestBody = {
            branchCode: formValue.branchCode?.value,
            layoutType: formValue.layoutType,
            topicName: formValue.topicName,
            frameIds: formValue.frameIds,
        };

        const respone$ = this.isEditing
                ? this._service.updateTopic(this.sourceValue!.topicId, requestBody)
                : this._service.createTopic(requestBody);
        respone$.subscribe((respone) => this._matDialogRef.close(respone));
    }
    private setFormValue(source: Topic): void{
        this.formGroup.setValue({
            branchCode: source.branchCode 
                ? { text: source.branchCode, value: source.branchCode}
                : null,
            layoutType: source.layoutType,
            topicName: source.topicName,
            frameIds: source.frames?.map(f => f.frameId) ?? [],
        })
    }
}