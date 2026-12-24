import { Component, inject, signal } from "@angular/core";
import { PhototakTopicService } from "../services/phototak-topic.service";
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from "@angular/material/dialog";
import { MatButtonModule } from "@angular/material/button";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatSelectModule } from "@angular/material/select";
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from "@angular/forms";
import { ValidationMessages } from "@next/d-mat-component";
import { PhototakBranchService } from "../services/phototak-branch.service";
import { IOption, LayoutType } from "@next.client/shared";
import { map } from "rxjs";
import { PhototakFrameService } from "../services/phototak-frame.service";
import { Frame } from "../models/phototak/frame";

const REQUIRED_WIDTH = 1200;
const REQUIRED_HEIGHT = 1800;

type ImageField = 'subject' | 'background' | 'overlay';

@Component({
    selector: 'phototak-frame-form',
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
                    <mat-label i18n="@@photobooth.topic">Chủ đề</mat-label>
                        <mat-select formControlName="topicIds" multiple>
                            @for (option of topicOptions(); track option.value) {
                                <mat-option [value]="option.value">{{ option.text }}</mat-option>
                            }
                        </mat-select>
                    <mat-error d-validation-messages i18n-label="@@photobooth.topic" label="Chủ đề"></mat-error>
                </mat-form-field>

                <mat-form-field>
                    <mat-label i18n="@@photobooth.frameName">Tên frame</mat-label>
                    <input matInput formControlName="frameName" />
                    <mat-error d-validation-messages i18n-label="@@photobooth.frameName" label="Tên frame"></mat-error>
                </mat-form-field>

                @for (field of imageFields; track field) {
                    <div class="flex flex-col gap-1">
                        <label i18n="@@photobooth.mustBeX" class="text-sm font-medium">{{ imageLabels[field] }} (bắt buộc {{ requiredWidth }}x{{ requiredHeight }})</label>
                        <input type="file" accept="image/png,image/jpeg" (change)="onFileSelected($event, field)" />

                        @if (imageErrors()[field]) {
                            <p class="text-xs text-[var(--mat-sys-error)]">{{ imageErrors()[field] }}</p>
                        }

                        @if (previewUrls()[field]) {
                            <img [src]="previewUrls()[field]" class="max-w-32 max-h-32 rounded border object-contain" />
                        }
                    </div>
                }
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
export class PhototakFrameForm {
    private _service = inject(PhototakFrameService);
    private _matDialogRef = inject(MatDialogRef<PhototakFrameForm>);
    private _branchService = inject(PhototakBranchService);
    private _topicService = inject(PhototakTopicService);
    readonly branchOptions = signal<IOption[]>([]);
    readonly topicOptions = signal<IOption[]>([]);
    readonly sourceValue: Frame | null;
    readonly layout = LayoutType;

    readonly requiredWidth = REQUIRED_WIDTH;
    readonly requiredHeight = REQUIRED_HEIGHT;
    readonly imageFields: ImageField[] = ['subject', 'background', 'overlay'];
    readonly imageLabels: Record<ImageField, string> = {
        subject: $localize`:@@photobooth.subjectImage:Ảnh chủ thể (Subject)`,
        background: $localize`:@@photobooth.backgroundImage:Ảnh nền (Background)`,
        overlay: $localize`:@@photobooth.overlayImage:Ảnh phủ (Overlay)`,
    };

    readonly previewUrls = signal<Record<ImageField, string | null>>({
        subject: null,
        background: null,
        overlay: null,
    });

    readonly imageErrors = signal<Record<ImageField, string | null>>({
        subject: null,
        background: null,
        overlay: null,
    });

    get isEditing() {
        return !!this.sourceValue;
    }

    get title() {
        return this.isEditing ? $localize`:@@photobooth.editFrame:Chỉnh sửa frame` : $localize`:@@photobooth.addFrame:Thêm frame`;
    }

    formGroup = new FormGroup({
        branchCode: new FormControl<IOption | null>(null),
        topicIds: new FormControl<number[]>([], {
            validators: [Validators.required, Validators.minLength(1)],
            nonNullable: true,
        }),
        frameName: new FormControl('', {
            validators: [Validators.required],
            nonNullable: true,
        }),
        subject: new FormControl('', {
            validators: [Validators.required],
            nonNullable: true,
        }),
        background: new FormControl('', {
            validators: [Validators.required],
            nonNullable: true,
        }),
        overlay: new FormControl('', {
            validators: [Validators.required],
            nonNullable: true,
        }),
    });

    constructor() {
        this._branchService.fetchOptions()
            .pipe(map(items => items.map(i => ({ text: i.branchName, value: i.branchCode }))))
            .subscribe(options => this.branchOptions.set(options));

        this._topicService.fetchOptions()
            .pipe(map(items => items.map(i => ({ text: i.topicName, value: i.topicId }))))
            .subscribe(options => this.topicOptions.set(options));

        const source = inject(MAT_DIALOG_DATA) as Frame | undefined;
        this.sourceValue = source || null;
        if (source) this.setFormValue(source);
    }

    onFileSelected(event: Event, field: ImageField): void {
        const input = event.target as HTMLInputElement;
        const file = input.files?.[0];
        if (!file) return;

        const reader = new FileReader();

        reader.onload = () => {
            const result = reader.result as string;

            const img = new Image();

            img.onload = () => {
                if (img.width !== REQUIRED_WIDTH || img.height !== REQUIRED_HEIGHT) {
                    this.imageErrors.update(current => ({
                        ...current,
                        [field]: $localize`:@@photobooth.theImageMustBeXThe:Ảnh phải có kích thước ${REQUIRED_WIDTH}:requiredWidth:x${REQUIRED_HEIGHT}:requiredHeight:, ảnh hiện tại là ${img.width}:width:x${img.height}:height:`,
                    }));
                    this.formGroup.get(field)?.setValue('');
                    this.previewUrls.update(current => ({ ...current, [field]: null }));
                    return;
                }

                this.imageErrors.update(current => ({ ...current, [field]: null }));
                this.previewUrls.update(current => ({ ...current, [field]: result }));

                const base64 = result.split(',')[1];
                this.formGroup.get(field)?.setValue(base64);
            };

            img.onerror = () => {
                this.imageErrors.update(current => ({
                    ...current,
                    [field]: $localize`:@@photobooth.theFileIsNotAValid:File không phải là ảnh hợp lệ`,
                }));
                this.formGroup.get(field)?.setValue('');
                this.previewUrls.update(current => ({ ...current, [field]: null }));
                input.value = '';
            };

            img.src = result;
        };

        reader.onerror = () => {
            this.imageErrors.update(current => ({
                ...current,
                [field]: $localize`:@@photobooth.couldNotReadTheFile:Không thể đọc file`,
            }));
            input.value = '';
        };

        reader.readAsDataURL(file);
    }

    submit(): void {
        if (this.formGroup.invalid) return this.formGroup.markAllAsTouched();
        if (Object.values(this.imageErrors()).some(err => err)) return;

        const formValue = this.formGroup.getRawValue();

        const requestBody = {
            branchCode: formValue.branchCode?.value,
            branchName: formValue.branchCode?.text,
            frameName: formValue.frameName,
            topicIds: formValue.topicIds,
            subject: formValue.subject,
            background: formValue.background,
            overlay: formValue.overlay,
        };

        const response$ = this.isEditing
            ? this._service.updateFrame(this.sourceValue!.frameId, requestBody)
            : this._service.createFrame(requestBody);

        response$.subscribe((response) => this._matDialogRef.close(response));
    }

    private setFormValue(source: Frame): void {
        this.formGroup.patchValue({
            branchCode: source.branchCode
                ? { text: source.branchName ?? source.branchCode, value: source.branchCode }
                : null,
            frameName: source.frameName,
            topicIds: source.topics?.map(t => t.topicId) ?? [],
        });

        this.previewUrls.set({
            subject: source.subject,
            background: source.background,
            overlay: source.overlay,
        });
    }

}