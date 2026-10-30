import { computed, inject, Injectable, signal, Signal } from '@angular/core';
import {
  MatSnackBar,
  MatSnackBarConfig,
  MatSnackBarRef,
} from '@angular/material/snack-bar';
import { FileUploadingProgressComponent } from '../components/file-uploader/file-uploader.component';
import { SelectionModel } from '@angular/cdk/collections';

export interface IFileProgress {
  name: string;
  progress: Signal<number>;
  loaded: Signal<number>;
  total: Signal<number>;
  file: File;
}
/**
 * A service for managing the state and progress of file uploads.
 *
 * The `FileUploadManager` acts as a centralized controller for handling
 * interactions between the file uploader component and its preview counterpart.
 *
 * It maintains a list of all currently uploading or uploaded files,
 * exposes their progress, and provides methods to upload new files,
 * reset the upload state, or close any UI progress indicators.
 *
 * This service is typically used in conjunction with components that:
 *   - Handle file input selection and uploading
 *   - Display progress bars or previews for each uploaded file
 */
@Injectable({
  providedIn: 'root',
})
export class FileUploadManager {
  private readonly _snackBar = inject(MatSnackBar);
  private _snackBarRef: MatSnackBarRef<FileUploadingProgressComponent> | null =
    null;

  private readonly _files = signal<IFileProgress[]>([]);

  protected selectionModel = new SelectionModel<{ name: string }>(
    true,
    [],
    true,
    (a: any, b: any) => a.name === b.name
  );

  get files(): Signal<IFileProgress[]> {
    return computed(() => this._files());
  }

  setFiles(files: File | File[]): void {
    this.selectionModel.setSelection(...[files].flat().filter(Boolean));
  }

  upload(
    files: FileList | File[],
    config?: MatSnackBarConfig
  ): IFileProgress[] {
    const filesArray = Array.from(files);

    this.selectionModel.select(...Array.from(files));

    return filesArray.map((file) => this.startUploadProgress(file, config));
  }

  clear(): void {
    this._files.set([]);
    this.selectionModel.clear();
  }

  reset(): void {
    this.clear();
    this.closeProgressBlock();
  }

  closeProgressBlock(): void {
    this._snackBarRef?.dismiss();
    this._snackBarRef = null;
  }

  classifyFilesByDuplication(files: FileList | File[]): [File[], File[]] {
    const filesArray = Array.from(files);

    const [newFiles, dupeFiles] = filesArray.reduce(
      ([news, dupes]: [File[], File[]], file: File) => {
        const isDuplicate = this.selectionModel.isSelected(file);

        isDuplicate ? dupes.push(file) : news.push(file);

        return [news, dupes] as [File[], File[]];
      },
      [[], []]
    );

    return [newFiles, dupeFiles];
  }

  private startUploadProgress(
    file: File,
    config?: MatSnackBarConfig
  ): IFileProgress {
    const fileProgress = {
      name: file.name,
      progress: signal<number>(0),
      loaded: signal<number>(0),
      total: signal<number>(0),
      file: file,
    };

    const reader = new FileReader();

    reader.onprogress = (event: ProgressEvent<FileReader>) => {
      if (event.lengthComputable) {
        fileProgress.progress.update((_) =>
          Math.round((event.loaded / event.total) * 100)
        );
        fileProgress.loaded.update((_) => event.loaded);
        fileProgress.total.update((_) => event.total);
      }
    };

    reader.onloadend = () => {
      fileProgress.progress.update((_) => 100);
    };

    reader.readAsDataURL(file);

    this._files.update((files) => [fileProgress, ...files]);

    if (!this._snackBarRef) {
      this._snackBarRef = this._snackBar.openFromComponent(
        FileUploadingProgressComponent,
        {
          ...config,
          panelClass: ['file-upload-progress', ...(config?.panelClass || [])],
        }
      );
    }

    return fileProgress;
  }
}
