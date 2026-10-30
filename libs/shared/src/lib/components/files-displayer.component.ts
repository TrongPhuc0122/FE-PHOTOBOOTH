import { Component, input, output, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { coerceBooleanProperty } from '@angular/cdk/coercion';
import { DocViewerComponent, Previewer } from '@next/d-mat-component';

@Component({
  selector: 'files-displayer',
  imports: [MatIconModule, MatTooltipModule, DocViewerComponent],
  template: `
    @for(file of files(); track file.name) {
    <div
      class="cursor-pointer relative"
      (click)="openPreviwer(file, viewer)"
      [matTooltip]="enableFileNameTooltip() ? file.name : null"
    >
      <span [class]="'file-extension file-' + file.extension"></span>
      @if (removable()) {
      <mat-icon
        class="text-[var(--mat-sys-error)] absolute -top-3 -right-3 scale-75"
        i18n-matTooltip="@@file.remove"
        matTooltip="Bỏ tệp"
        matTooltipPosition="above"
        (click)="$event.stopPropagation(); remove.emit(file)"
      >
        cancel
      </mat-icon>
      }
    </div>
    }

    <d-doc-viewer
      class="absolute"
      [url]="previewUrl() || ''"
      [viewer]="previewer()"
      #viewer
    ></d-doc-viewer>
  `,
  styles: [
    `
      :host {
        @apply flex gap-x-3 gap-y-2 flex-wrap *:basis-[32px];
      }
    `,
  ],
})
export class FilesDisplayerComponent {
  files = input.required<
    {
      name: string;
      extension: string;
      previewer: Previewer;
      url: string;
    }[]
  >();

  enableFileNameTooltip = input<boolean, boolean | string>(false, {
    transform: (v: string | boolean) => coerceBooleanProperty(v),
  });

  removable = input<boolean, boolean | string>(false, {
    transform: (v: string | boolean) => coerceBooleanProperty(v),
  });

  remove = output<{
    name: string;
    extension: string;
    previewer: Previewer;
    url: string;
  }>();

  previewUrl = signal<string | null>(null);
  previewer = signal<Previewer>(Previewer.Google);

  openPreviwer(
    file: {
      previewer: Previewer;
      url: string;
    },
    previewer: DocViewerComponent
  ): void {
    this.previewUrl.set(file.url);
    this.previewer.set(file.previewer);

    previewer.open();
  }
}
