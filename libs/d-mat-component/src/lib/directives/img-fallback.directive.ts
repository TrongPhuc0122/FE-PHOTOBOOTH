import { Directive, HostListener, input } from '@angular/core';

/**
 * Directive for <img> elements that provides a fallback image source
 * when the original image fails to load (on error event).
 * 
 * Usage:
 * ```html
 * <img src="original.jpg" d-fallback />
 * ```
 * 
 * If the image at `src` fails to load, the directive will replace it with
 * the fallback image specified by the `d-fallback` input.
 * If no fallback value is provided, it defaults to `'default-img.png'` which is provided in the assets when installed the package.
 */
@Directive({
  selector: 'img[d-fallback]',
})
export class ImgFallbackDirective {
  handleImgError = input<string>('', { alias: 'd-fallback' });

  ngOnInit(): void {
  }

  @HostListener('error', ['$event'])
  handleError(event: Event): void {
    const image = event.target as HTMLInputElement;
    image.src = `${this.handleImgError() || 'default-img.png'}`;
  }
}
