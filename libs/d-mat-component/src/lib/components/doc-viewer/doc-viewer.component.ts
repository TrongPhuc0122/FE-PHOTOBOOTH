import { Component, input, output, viewChild } from '@angular/core';
import { MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { NgxDocViewerModule } from 'ngx-doc-viewer';
import { Modal, ModalDialog } from '../modal/modal.component';
import { ImgFallbackDirective } from '../../directives/img-fallback.directive';
import { ImgZoomerDirective } from '../../directives/img-zoomer.directive';
import { ModalModule } from '../../modules';

export enum Previewer {
  Pdf = 'pdf',
  Google = 'google',
  Mammoth = 'mammoth',
  Office = 'office',
  Url = 'url',
  Image = 'image',
}

/**
 * Component for rendering document previews in a modal dialog.
 *
 * Built on top of `ngx-doc-viewer`, this component supports multiple preview modes for various document formats
 * such as PDF, Word, Google Docs, images, and others.
 *
 * Use the `<d-doc-viewer>` selector in the template.
 *
 * Inputs:
 * - `url` (string, required): The URL of the document to preview.
 *
 * - `viewer` ("pdf" | "google" | "mammoth" | "office" | "url" | "image"):
 *    The document renderer type to use.
 *
 * - `viewerUrl` (string):
 *    Location of the document renderer. Only use this option for viewers other than Google or Office.
 *
 * - `queryParams` (string):
 *    Query parameters to append to the viewer URL.
 *
 * - `disableContent` ("none" | "all" | "popout" | "popout-hide"):
 *    Controls overlays on the viewer iframe:
 *      - `none`: no overlay.
 *      - `all`: overlays the whole iframe, disabling all interactions.
 *      - `popout`: overlays just the popout button/menu (Google or Office), disables clicking but allows text selection.
 *        The popout button remains visible but not clickable.
 *      - `popout-hide`: like `popout` but overlays with white (hides the button), may show a white block during loading for Google viewer.
 *
 * - `overrideLocalhost` (string):
 *    If your documents are served locally (e.g. from assets folder) but viewed via an external viewer (Google, Office),
 *    they won't be accessible. Use this to replace `localhost` in the URL with a publicly accessible base URL.
 *    Example: `overrideLocalhost="https://angular-doc-viewer.firebaseapp.com/"`
 *
 * - `googleCheckContentLoaded` (boolean):
 *    Enables polling to check if Google viewer content is fully loaded.
 *
 * - `googleCheckInterval` (number):
 *    Interval in milliseconds between checks for Google viewer content load status.
 *
 * - `googleMaxChecks` (number):
 *    Maximum number of polling attempts to check content load.
 *
 * Outputs:
 * - `loaded` (void):
 *    Event emitted when Google viewer content has loaded successfully.
 *
 * Methods:
 * - `open()`: Opens the document viewer in a modal dialog.
 *
 * Usage example:
 *
 * ```html
 * <d-doc-viewer
 *   [url]="previewUrl() || ''"
 *   [viewer]="previewer()"
 *   #viewer
 * ></d-doc-viewer>
 * ```
 *
 * ```ts
 * previewUrl = signal<string>('');
 * previewer = signal<Previewer>(Previewer.Pdf);
 *
 * onPreviewFile(
 *   file: { previewer: Previewer; url: string },
 *   viewer: DocViewerComponent
 * ): void {
 *   this.previewUrl.set(file.url);
 *   this.previewer.set(file.previewer);
 *
 *   viewer.open();
 * }
 * ```
 *
 * - The `url` and `viewer` inputs are reactive signals controlling the document source and the previewer type.
 * - The `#viewer` template reference variable allows direct access to the component instance.
 * - Calling `viewer.open()` opens the document preview in a modal dialog.
 */
@Component({
  selector: 'd-doc-viewer',
  imports: [
    NgxDocViewerModule,
    MatIconModule,
    ImgFallbackDirective,
    ImgZoomerDirective,
    ModalModule,
  ],
  template: `
    <d-modal>
      <ng-template dModalContent>
        <article
          class="d-doc-viewer border-t border-b border-[var(--mat-sys-outline-variant)]"
        >
          <mat-icon
            class="absolute -top-12 right-4 z-10 text-white cursor-pointer"
            (click)="close()"
            >close</mat-icon
          >
          <div
            class="relative w-[calc(100vw-16px)] h-[85vh] overflow-auto grid"
            [class]="
              viewer() === 'mammoth' || viewer() === 'url'
                ? 'bg-[var(--mat-sys-surface-container-lowest)]'
                : viewer() === 'image'
                ? 'grid justify-center'
                : ''
            "
          >
            @if (viewer() === 'image') {
            <img
              [src]="url()"
              title="Preview image"
              class="max-h-[calc(100vh-120px)] max-w-[calc(100vw-20px)] place-self-center"
              d-fallback
              d-zoomer
            />
            } @else {
            <ngx-doc-viewer
              [url]="url()"
              [viewer]="$any(viewer())"
              [viewerUrl]="viewer() === 'url' ? viewerUrl() : ''"
              [queryParams]="viewer() === 'google' ? queryParams() : ''"
              [disableContent]="disableContent()"
              [overrideLocalhost]="overrideLocalhost()"
              [googleCheckContentLoaded]="googleCheckContentLoaded()"
              style="width:100%;height:85vh;"
              (loaded)="loaded.emit()"
            ></ngx-doc-viewer>
            }
          </div>
        </article>
      </ng-template>
    </d-modal>
  `,
})
export class DocViewerComponent {
  url = input.required<string>();
  viewer = input<Previewer, string | Previewer>(Previewer.Google, {
    transform: (v: string | Previewer) => {
      const previewerMap = Object.entries(Previewer).reduce(
        (acc, [key, val]) => {
          acc[val.toLowerCase()] = val;
          return acc;
        },
        {} as Record<string, Previewer>
      );

      return previewerMap[v.toLowerCase()] || Previewer.Google;
    },
  });
  /*
   location of the document renderer. Only use this option for other viewers then google or office.
  */
  viewerUrl = input<string>('');
  queryParams = input<string>('');
  /*
    - none: no overlay

    - all: adds an overlay to the whole iframe, which makes nothing in the document clickable/selectable

    - popout: adds an overlay over Google's popout button or Office popout and menu which disables just this button/menu but keeps giving the 
      possibility to select text. The popout button is still visible (for Google during a few seconds) but not clickable.

    - popout-hide: see popout, instead of a transparent overlay a white one. This really hides the button but you'll see a white block while
      loading for the Google viewer.
  */
  disableContent = input<'none' | 'all' | 'popout' | 'popout-hide'>('none');
  /*
  overrideLocalhost: documents from the assets folder are not publicly available and therefor won't show in an external viewer (google, office). If the site is already published to public server, then pass that url and if will replace localhost by the other url. Like: overrideLocalhost="https://angular-doc-viewer.firebaseapp.com/"
   */
  overrideLocalhost = input<string>('');
  // If true it will check by interval if the content is loaded.
  googleCheckContentLoaded = input<boolean>(true);
  //The interval in milliseconds that is checked whether the iframe is loaded.
  googleCheckInterval = input<number>(3000);
  //max number of retries Output:
  googleMaxChecks = input<number>(5);

  // Loaded is for google only
  loaded = output<void>();

  private readonly _modal = viewChild.required(Modal);

  open(): MatDialogRef<ModalDialog> {
    return this._modal().open({
      panelClass: 'modal-transparent',
      backdropClass: 'bg-[var(--mat-sys-shadow)]',
    });
  }

  close() {
    return this._modal().dialogRef?.close();
  }
}
