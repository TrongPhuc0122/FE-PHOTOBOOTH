import { coerceBooleanProperty } from '@angular/cdk/coercion';
import {
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  Input,
  output,
  Renderer2,
  signal,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NgControl } from '@angular/forms';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatButtonModule, MatIconButton } from '@angular/material/button';
import {
  trigger,
  state,
  style,
  transition,
  animate,
} from '@angular/animations';
import {
  DocViewerComponent,
  Previewer,
} from '../doc-viewer/doc-viewer.component';
import { take } from 'rxjs';
import {
  FileUploadManager,
  IFileProgress,
} from '../../services/file-upload.service';
import { bytesFormatting, getFilePreviewer } from '../../utils/common-utils';
import { FileType } from '../../models/file-type';
import { FILE_UPLOADER_INTL } from '../../tokens/d-mat-component-intl-tokens';
import { DMatComponentIntl } from '../../models';
import { MatSnackBarConfig } from '@angular/material/snack-bar';

/**
 * This component implements a file uploader with drag-and-drop, clipboard paste,
 * and file selection support. It also implements ControlValueAccessor to integrate
 * with Angular forms.
 *
 * Inputs:
 * - `allowDuplicate` (boolean | string): Whether to allow uploading duplicate files.
 *
 * - `compareBy` ((a: any, b: any) => boolean): Custom comparator function to determine
 *   if two files are duplicates.
 *
 * - `disabled` (boolean): Disables the uploader UI and interactions.
 *
 * Outputs:
 * - `onFileChange` (File[]): Emits when the file list changes after upload or removal.
 *
 * Usage example:
 *
 * ```html
 * <d-file-uploader
 *   [allowDuplicate]="false"
 *   (valueChange))="handleFiles($event)"
 * ></d-file-uploader>
 * ```
 */
@Component({
  selector: 'd-file-uploader',
  exportAs: 'fileUploader',
  imports: [MatButtonModule],
  template: `
    <img
      #uploadIcon
      src="file-upload.png"
      class="max-w-16 rounded-2xl bg-[var(--mat-sys-primary-container)] mb-4"
    />
    <p class="text-xl font-light">{{ fileUploaderIntl.dropPasteHint }}</p>
    <p class="text-sm font-light">{{ fileUploaderIntl.orSeparatorHint }}</p>
    <button
      mat-button
      aria-describedby="Upload button"
      [disabled]="disabled"
      (click)="fileInput.click()"
    >
      {{ fileUploaderIntl.uploadBtnLabel }}
    </button>
    @if (displaySupportedTypeText()) {
    <p class="text-sm font-light text-[var(--mat-sys-outline-variant)] mt-2">
      {{ fileUploaderIntl.supportedFileTypesHint }}
      <span class="text-[var(--mat-sys-outline)]">
        @if (accept() === '*') { JPG, JPEG, PNG, PDF, XLSX, DOCX, PPTX } @else {
        {{ readableTypes() }}
        }
      </span>
    </p>
    }
    <label class="cursor-pointer" for="fileInput">
      <input
        #fileInput
        class="hidden"
        type="file"
        [multiple]="multiple()"
        [disabled]="disabled"
        [accept]="accept()"
        (change)="uploadFiles($any($event.target).files || null)"
      />
    </label>
  `,
  styles: [
    `
      :host {
        @apply rounded-[36px] m-5 px-2 border-4 border-[var(--mat-sys-outline-variant)] border-dashed transition-all w-96 h-80 max-sm:max-w-fit flex flex-col justify-center items-center gap-y-1;
      }
    `,
  ],
  providers: [
    {
      provide: FILE_UPLOADER_INTL,
      useFactory: (intl: DMatComponentIntl) => intl.getIntl('fileUploader'),
      deps: [DMatComponentIntl],
    },
  ],
})
export class FileUploaderComponent implements ControlValueAccessor {
  snackBarConfig = input<MatSnackBarConfig>({ horizontalPosition: 'end' });

  classList = input<string[], string | string[]>([], {
    alias: 'class',
    transform: (v: string | string[]) => [v].flat().join(' ').split(' '),
  });

  accept = input<string, string | string[] | FileType | FileType[]>('*', {
    transform: (v: string | string[] | FileType | FileType[]) => {
      const flatten = (
        val: string | string[] | FileType | FileType[]
      ): string[] => {
        if (typeof val === 'string') {
          return [val];
        }

        if (Array.isArray(val)) {
          return val.flatMap(flatten);
        }

        return [val];
      };

      return flatten(v)
        .flatMap((value) => value.split(',')) // tách nếu có nhiều định dạng trong 1 string (như WORD)
        .map((v) => v.trim()) // loại bỏ khoảng trắng thừa
        .filter(Boolean) // loại bỏ giá trị rỗng
        .join(',');
    },
  });

  multiple = input<boolean, boolean | string>(true, {
    transform: (v: boolean | string) => coerceBooleanProperty(v),
  });

  private readonly _fileManager = inject(FileUploadManager);
  private readonly _renderer = inject(Renderer2);
  protected readonly fileUploaderIntl = inject(FILE_UPLOADER_INTL);
  private readonly _elementRef = inject(ElementRef);
  readonly ngControl = inject(NgControl, { self: true, optional: true });
  private readonly _uploadIcon =
    viewChild.required<ElementRef<HTMLImageElement>>('uploadIcon');

  private readonly _extensionMap: Record<FileType, string[]> = {
    [FileType.Image]: ['JPG', 'PNG', 'GIF'],
    [FileType.Video]: ['MP4'],
    [FileType.Audio]: ['MP3'],
    [FileType.Pdf]: ['PDF'],
    [FileType.Word]: ['DOC', 'DOCX'],
    [FileType.Excel]: ['XLS', 'XLSX'],
    [FileType.Text]: ['TXT'],
    [FileType.Csv]: ['CSV'],
    [FileType.Ppt]: ['PPT', 'PPTX'],
    [FileType.Zip]: ['ZIP'],
    [FileType.Json]: ['JSON'],
    [FileType.Xml]: ['XML'],
  };

  protected readableTypes = computed(() => {
    const typeArray = this.parseAcceptToFileTypes(this.accept());
    const extensions = typeArray.flatMap(
      (type) => this._extensionMap[type] || []
    );

    return [...new Set(extensions)].join(', ');
  });

  displaySupportedTypeText = input<boolean, boolean | string>(true, {
    transform: (v: boolean | string) => coerceBooleanProperty(v),
  });

  allowDuplicate = input<boolean, boolean | string>(false, {
    transform: (v: string | boolean) => coerceBooleanProperty(v),
  });

  valueChange = output<File[]>();
  duplicate = output<File[]>();
  selectedNone = output<void>();
  fileRejected = output<File[]>();

  @Input()
  get value() {
    return this._value;
  }
  set value(files: File[]) {
    this.writeValue(files);
  }
  private _value: File[] = [];

  protected isDragOver = false;

  onChange: (files: File[]) => void = () => {};
  onTouched: () => void = () => {};

  @Input()
  get disabled() {
    return this._disabled;
  }
  set disabled(req: boolean | string) {
    this._disabled = coerceBooleanProperty(req);
    this.setDisabledState(this._disabled);
  }
  private _disabled: boolean = false;

  private _listenersRemover: (() => void)[] = [];

  constructor() {
    if (this.ngControl != null) {
      this.ngControl.valueAccessor = this;
    }

    this.registerHostListeners();

    effect(() => this.setHostClasses());
  }

  writeValue(files: File[] | File): void {
    this._fileManager.setFiles(files);
    this._value = [files].flat().filter(Boolean);
  }

  registerOnChange(fn: any): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: any): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this._renderer.setProperty(
      this._elementRef.nativeElement,
      'disabled',
      isDisabled
    );
  }

  uploadFiles(files: FileList | File[] | null): void {
    if (!files || files.length < 1) {
      this.selectedNone.emit();
      return;
    }

    const validTypeFiles = this.getFilesWithValidType(files);

    const rejectedFiles = Array.from(files).filter((f) =>
      validTypeFiles.some((vf) => vf.name !== f.name)
    );

    if (rejectedFiles.length) this.fileRejected.emit(rejectedFiles);

    if (!validTypeFiles.length) return;

    const [newFiles, dupeFiles] =
      this._fileManager.classifyFilesByDuplication(validTypeFiles);

    let uploadedFiles;

    if (!this.allowDuplicate() && dupeFiles.length) {
      this.duplicate.emit(dupeFiles);

      uploadedFiles = this._fileManager
        .upload(newFiles, this.snackBarConfig())
        .map((f) => f.file);
    } else {
      uploadedFiles = this._fileManager
        .upload(validTypeFiles, this.snackBarConfig())
        .map((f) => f.file);
    }

    this.emitValue(uploadedFiles);
  }

  protected handlePasteEvent(event: ClipboardEvent): void {
    if (this.disabled) return;

    let files = Array.from(event.clipboardData?.files || []).map((f) => {
      const newFile = new File(
        [f],
        f.name.includes('image.png') || f.name.includes('ảnh.png')
          ? `${new Date().getTime()}.png`
          : f.name, // Allow duplicate for captured screen images
        {
          type: f.type,
        }
      );
      return newFile;
    });
    this.uploadFiles(files || null);
  }

  protected handleDragOverEvent(event: DragEvent) {
    if (this.disabled) return;

    event.preventDefault();
    event.stopPropagation();
    if (this.isDragOver) return;
    this.isDragOver = true;
    this.activateAnimation();
  }

  protected handleDragLeaveEvent(event: DragEvent) {
    if (this.disabled) return;

    event.preventDefault();
    event.stopPropagation();
    this.isDragOver = false;
    this.deactivateAnimation();
  }

  protected handleDropEvent(event: DragEvent): void {
    if (this.disabled) return;

    event.preventDefault();
    event.stopPropagation();
    let fileList = event.dataTransfer?.files;
    this.uploadFiles(fileList || null);
    this.deactivateAnimation();
  }

  //#region Private Methods
  private activateAnimation(): void {
    this._renderer.addClass(
      this._elementRef.nativeElement,
      '!border-[var(--mat-sys-primary-container)]'
    );
    this._renderer.addClass(this._uploadIcon().nativeElement, 'animate-bounce');
  }

  private deactivateAnimation(): void {
    this._renderer.removeClass(
      this._elementRef.nativeElement,
      '!border-[var(--mat-sys-primary-container)]'
    );
    this._renderer.removeClass(
      this._uploadIcon().nativeElement,
      'animate-bounce'
    );
  }

  private parseAcceptToFileTypes(accept: string): FileType[] {
    const map: Record<string, FileType> = {};

    for (const [key, value] of Object.entries(FileType)) {
      value.split(',').forEach((v) => {
        map[v.trim()] = value as FileType;
      });
    }

    const parts = accept
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean);

    const resultSet = new Set<FileType>();

    for (const part of parts) {
      const fileType = map[part];
      if (fileType) {
        resultSet.add(fileType);
      }
    }

    return [...resultSet];
  }

  private setHostClasses(): void {
    this.classList().forEach((c) =>
      this._renderer.addClass(this._elementRef.nativeElement, c)
    );
  }

  private registerHostListeners(): void {
    this._listenersRemover.push(
      this._renderer.listen(
        this._elementRef.nativeElement,
        'dragover',
        (event: DragEvent) => this.handleDragOverEvent(event)
      )
    );

    this._listenersRemover.push(
      this._renderer.listen(
        this._elementRef.nativeElement,
        'dragleave',
        (event: DragEvent) => this.handleDragLeaveEvent(event)
      )
    );

    this._listenersRemover.push(
      this._renderer.listen(
        this._elementRef.nativeElement,
        'drop',
        (event: DragEvent) => this.handleDropEvent(event)
      )
    );

    this._listenersRemover.push(
      this._renderer.listen(
        this._elementRef.nativeElement,
        'paste',
        (event: ClipboardEvent) => this.handlePasteEvent(event)
      )
    );
  }

  private getFilesWithValidType(files: FileList | File[]): File[] {
    const acceptTypes = this.parseAcceptToFileTypes(this.accept()).flatMap(
      (t) => t.split(',')
    );

    const filesArray = Array.from(files);

    return acceptTypes.length
      ? filesArray.filter((f) => acceptTypes.includes(f.type as FileType))
      : filesArray;
  }

  private emitValue(files: File[]): void {
    this._value = this._value.concat(files);

    this.onChange(this.value);
    this.valueChange.emit(this.value);
  }
  //#endregion

  ngOnDestroy(): void {
    this._fileManager.reset();
    this._listenersRemover.forEach((remove) => remove());
  }
}

/**
 * Displays the progress of files currently being uploaded.
 * Supports collapsing the UI and previewing files.
 *
 * The component reacts to internal signals provided by the file manager service.
 */
@Component({
  selector: 'd-file-uploading-progress',
  imports: [
    MatProgressBarModule,
    MatProgressSpinnerModule,
    MatIconModule,
    MatIconButton,
    DocViewerComponent,
  ],
  template: `
    <article>
      <section
        class="relative flex items-center gap-2 p-4 border-b border-[var(--mat-sys-outline-variant)]"
        (click)="collapsed.set(!collapsed())"
      >
        <h3 class="font-medium text-lg text-[var(--mat-sys-primary)]">
          {{
            loaded()
              ? fileUploaderIntl.popupUploadCompleteLabel
              : fileUploaderIntl.popupUploadInProgressLabel
          }}
        </h3>

        @if (loaded()) {
        <mat-icon class="text-emerald-500">check_circle</mat-icon>
        }

        <button
          mat-icon-button
          aria-describedby="Close / Hide button"
          class="!absolute scale-75 top-1/2 right-1 -translate-y-1/2"
          (click)="
            $event.stopPropagation();
            collapsed() && loaded() ? close() : collapsed.set(!collapsed())
          "
        >
          @if (loaded() && collapsed()) {
          <mat-icon>close</mat-icon>
          } @else {<mat-icon
            class="transition-transform"
            [class]="collapsed() ? '-rotate-90' : 'rotate-90'"
            >chevron_right</mat-icon
          >
          }
        </button>
      </section>

      <section
        class="flex flex-col gap-6 max-h-60 overflow-y-auto scrollbar-none"
        [@detailExpand]="collapsed() ? 'collapsed' : 'expanded'"
      >
        @for (file of files(); track file.name) { @let inProgress =
        file.progress() < 100;
        <div class="relative flex flex-col gap-y-1 ps-4 pe-12 py-2 first:mt-3">
          <a
            class="font-medium cursor-pointer text-overflow max-w-96"
            (click)="openPreviewer(file)"
          >
            {{ file.name }}
          </a>

          <mat-progress-bar
            [class.uploading]="inProgress"
            mode="determinate"
            [value]="file.progress()"
          ></mat-progress-bar>

          <div class="flex justify-between">
            <span>{{
              inProgress
                ? bytesFormatting(file.loaded()) +
                  ' / ' +
                  bytesFormatting(file.total())
                : ''
            }}</span>
            <span
              [class]="
                inProgress
                  ? 'text-[var(--mat-sys-outline)]'
                  : 'text-[var(--mat-sys-primary)]'
              "
            >
              {{
                inProgress
                  ? fileUploaderIntl.fileUploadInProgressLabel
                  : fileUploaderIntl.fileUploadCompleteLabel
              }}
              <strong>{{ file.progress() }}%</strong>
            </span>
          </div>

          <button
            mat-icon-button
            aria-describedby="Loading status button"
            class="!absolute scale-75 top-1/2 right-1 -translate-y-1/2"
          >
            <mat-icon>{{ loaded() ? 'checked' : 'close' }}</mat-icon>
          </button>
        </div>
        }
      </section>
    </article>

    <d-doc-viewer
      [url]="previewUrl() || ''"
      [viewer]="previewer()"
    ></d-doc-viewer>
  `,
  styles: [
    `
      .uploading {
        --mdc-linear-progress-active-indicator-color: var(--mat-sys-outline);
      }
    `,
  ],
  animations: [
    trigger('detailExpand', [
      state('collapsed, void', style({ height: '0px', minHeight: '0' })),
      state('expanded', style({ height: '*' })),
      transition(
        'expanded <=> collapsed',
        animate('225ms cubic-bezier(0.4, 0.0, 0.2, 1)')
      ),
    ]),
  ],
  providers: [
    {
      provide: FILE_UPLOADER_INTL,
      useFactory: (intl: DMatComponentIntl) => intl.getIntl('fileUploader'),
      deps: [DMatComponentIntl],
    },
  ],
})
export class FileUploadingProgressComponent {
  private readonly _fileManager = inject(FileUploadManager);
  private readonly _docViewer = viewChild.required(DocViewerComponent);
  protected files = this._fileManager.files;
  protected readonly fileUploaderIntl = inject(FILE_UPLOADER_INTL);

  bytesFormatting = bytesFormatting;

  collapsed = signal<boolean>(false);

  loaded = computed(() => this.files().every((f) => f.progress() === 100));

  previewUrl = signal<string | null>(null);
  previewer = signal<Previewer>(Previewer.Google);

  protected close(): void {
    this._fileManager.closeProgressBlock();
  }

  protected openPreviewer(file: IFileProgress) {
    this.previewUrl.set(URL.createObjectURL(file.file));

    this.previewer.set(getFilePreviewer(file.file.type));

    this._docViewer()
      .open()
      .afterClosed()
      .pipe(take(1))
      .subscribe((_) => this.previewUrl.set(null));
  }
}
