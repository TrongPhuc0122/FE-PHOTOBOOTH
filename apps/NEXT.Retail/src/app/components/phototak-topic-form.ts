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
import { ValidationMessages } from "@next/d-mat-component";
//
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
                    <mat-label i18n="@@photobooth.layout">Bố cục</mat-label>
                    <mat-select formControlName="layoutType">
                        <mat-option i18n="@@photobooth.4Photos4cut" [value]="layout.FourCut">4 tấm (4-cut)</mat-option>
                        <mat-option i18n="@@photobooth.8Photos8cut" [value]="layout.EightCut">8 tấm (8-cut)</mat-option>
                        <mat-option i18n="@@photobooth.multiplePhotosMulticut" [value]="layout.MultiCut">Nhiều tấm (multi-cut)</mat-option>
                    </mat-select>
                    <mat-error
                        d-validation-messages
                        i18n-label="@@photobooth.layout" label="Bố cục"
                    ></mat-error>
                </mat-form-field>

                <mat-form-field>
                    <mat-label i18n="@@photobooth.topic">Chủ đề</mat-label>
                    <input matInput formControlName="topicName" />
                    <mat-error
                        d-validation-messages
                        i18n-label="@@photobooth.topic" label="Chủ đề"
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

                <div class="flex flex-col gap-1">
                    <label i18n="@@photobooth.coverImageRequired" class="text-sm font-medium">Ảnh đại diện (bắt buộc)</label>
                    <input type="file" accept="image/png,image/jpeg" (change)="onAvatarSelected($event)" />
                    @if (avatarError()) {
                        <p class="m-0 text-xs text-[var(--mat-sys-error)]">{{ avatarError() }}</p>
                    }
                    @if (avatarPreview()) {
                        <img [src]="avatarPreview()" i18n-alt="@@photobooth.coverImage" alt="Ảnh đại diện" class="max-h-32 max-w-32 rounded border object-contain" />
                    }
                </div>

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
export class PhototakTopicForm {
    private _service = inject(PhototakTopicService);
    private _matDialogRef = inject(MatDialogRef<PhototakTopicForm>);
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
        return this.isEditing ? $localize`:@@photobooth.editTopic:Chỉnh sửa chủ đề` : $localize`:@@photobooth.addTopic:Thêm chủ đề`;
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
        /** Tuỳ chọn: Topic không phụ thuộc Frame, có thể để trống. */
        frameIds: new FormControl<number[]>([], { nonNullable: true }),
        /** Base64 (không có tiền tố data:) — CreateTopicDto.Avatar là bắt buộc. */
        avatar: new FormControl('', { validators: [Validators.required], nonNullable: true }),
    });

    readonly avatarPreview = signal<string | null>(null);
    readonly avatarError = signal<string | null>(null);

    onAvatarSelected(event: Event): void {
        const file = (event.target as HTMLInputElement).files?.[0];
        if (!file) return;
        if (!/^image\/(png|jpeg)$/.test(file.type)) {
            this.avatarError.set($localize`:@@photobooth.onlyPngOrJpegImagesAre:Chỉ nhận ảnh PNG hoặc JPEG.`);
            return;
        }
        const reader = new FileReader();
        reader.onload = () => {
            const dataUrl = reader.result as string;
            this.avatarPreview.set(dataUrl);
            this.avatarError.set(null);
            this.formGroup.controls.avatar.setValue(dataUrl.split(',')[1] ?? '');
        };
        reader.onerror = () => this.avatarError.set($localize`:@@photobooth.couldNotReadTheImageFile:Không đọc được file ảnh.`);
        reader.readAsDataURL(file);
    }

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
        if (this.formGroup.controls.avatar.invalid) this.avatarError.set($localize`:@@photobooth.pleaseSelectACoverImage:Vui lòng chọn ảnh đại diện.`);
        if(this.formGroup.invalid) return this.formGroup.markAllAsTouched();

        const formValue = this.formGroup.getRawValue();

        const requestBody = {
            branchCode: formValue.branchCode?.value,
            layoutType: formValue.layoutType,
            topicName: formValue.topicName,
            avatar: formValue.avatar,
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
            frameIds: source.frames?.map(f => f.frameId).filter((id) => id != null) ?? [],
            avatar: source.base64Avatar ?? '',
        });
        if (source.avatar || source.base64Avatar)
            this.avatarPreview.set(source.base64Avatar ? `data:image/png;base64,${source.base64Avatar}` : source.avatar!);
    }
}