import {
  computed,
  Directive,
  ElementRef,
  inject,
  input,
  Renderer2,
} from '@angular/core';

/**
 * Directive for <img> elements to enable zoom in/out interactions.
 * 
 * Supports:
 * - Zooming with mouse wheel
 * - Drag to pan when zoomed
 * - Double click to zoom in/out toggle
 * - Pinch zoom on touch devices
 * 
 * Inputs:
 * - maxScale: maximum zoom scale (default tùy chỉnh)
 * - minScale: minimum zoom scale (thường là 1)
 * - zoomStep: bước tăng giảm zoom mỗi lần (wheel or double click)
 * 
 * Usage:
 * ```html
 * <img src="photo.jpg" d-zoomer [maxScale]="3" [minScale]="1" [zoomStep]="0.2" />
 * ```
 */
@Directive({
  selector: 'img[d-zoomer]',
})
export class ImgZoomerDirective {
  maxScale = input<number>(5);
  minScale = input<number>(0.5);
  zoomStep = input<number>(0.25);

  private readonly _element = inject(ElementRef<HTMLImageElement>);
  private readonly _renderer = inject(Renderer2);

  private _scale = 1;

  private _initialDistance: number | null = null;
  private _panning = false;
  private _pointX = 0;
  private _pointY = 0;
  private _zoomStep = computed(() => 1 + this.zoomStep());
  private _start = { x: 0, y: 0 };
  private _doubleClickDir = false;

  constructor() {
    this._renderer.addClass(this._element.nativeElement, 'transition-all');
    this._renderer.addClass(this._element.nativeElement, 'ease-linear');
    this._renderer.addClass(this._element.nativeElement, 'cursor-grab');
    this._renderer.setStyle(
      this._element.nativeElement,
      'transform-origin',
      '0px 0px'
    );
    this._renderer.setStyle(
      this._element.nativeElement,
      'transform',
      'scale(1) translate(0px, 0px)'
    );

    this.registerEventListeners();
  }

  ngAfterViewInit(): void {
    this._renderer.addClass(
      this._element.nativeElement.parentElement,
      '!overflow-hidden'
    );
  }

  private setTransform(): void {
    this._renderer.setStyle(
      this._element.nativeElement,
      'transform',
      `translate(${this._pointX}px, ${this._pointY}px) scale(${this._scale})`
    );
  }

  private onMouseDown(e: MouseEvent): void {
    e instanceof MouseEvent ? e.preventDefault() : null;
    this._start = {
      x: e.clientX - this._pointX,
      y: e.clientY - this._pointY,
    };
    this._panning = true;
  }

  private onMouseMove(e: MouseEvent): void {
    e instanceof MouseEvent ? e.preventDefault() : null;
    if (!this._panning) {
      return;
    }
    this._pointX = e.clientX - this._start.x;
    this._pointY = e.clientY - this._start.y;
    this.setTransform();
  }

  private onWheel(e: WheelEvent): void {
    e.preventDefault();
    const nativeElement = this._element.nativeElement;

    const xs =
      (e.clientX - nativeElement.offsetLeft - this._pointX) / this._scale;
    const ys =
      (e.clientY - nativeElement.offsetTop - this._pointY) / this._scale;

    this.calculateScale(e.deltaY > 0);

    this._pointX = e.clientX - nativeElement.offsetLeft - xs * this._scale;
    this._pointY = e.clientY - nativeElement.offsetTop - ys * this._scale;

    this.setTransform();
  }

  private onDoubleClick(e: MouseEvent): void {
    e.preventDefault();
    const nativeElement = this._element.nativeElement;

    const xs =
      (e.clientX - nativeElement.offsetLeft - this._pointX) / this._scale;
    const ys =
      (e.clientY - nativeElement.offsetTop - this._pointY) / this._scale;

    // If Zoom to limit ==> scale to normal
    if (this.calculateScale(this._doubleClickDir, 2)) {
      this._scale = 1;
      this._pointX = 0;
      this._pointY = 0;
    } else {
      this._pointX = e.clientX - nativeElement.offsetLeft - xs * this._scale;
      this._pointY = e.clientY - nativeElement.offsetTop - ys * this._scale;
    }

    this.setTransform();
  }

  private onTouchStart(event: TouchEvent): void {
    if (event.touches.length === 2) {
      this._initialDistance = this.getDistance(event.touches);
    }
  }

  private onTouchMove(event: TouchEvent): void {
    if (event.touches.length === 2 && this._initialDistance !== null) {
      const currentDistance = this.getDistance(event.touches);

      const scaleChange = currentDistance / this._initialDistance;

      const centerX = (event.touches[0].clientX + event.touches[1].clientX) / 2;
      const centerY = (event.touches[0].clientY + event.touches[1].clientY) / 2;

      const nativeElement = this._element.nativeElement;
      // const rect = nativeElement.getBoundingClientRect();

      const offsetX = centerX - nativeElement.offsetLeft - this._pointX;
      const offsetY = centerY - nativeElement.offsetTop - this._pointY;

      this._pointX -= offsetX * (scaleChange - 1);
      this._pointY -= offsetY * (scaleChange - 1);

      // Cập nhật tỷ lệ zoom
      this._scale *= scaleChange;
      this._initialDistance = currentDistance;

      // Áp dụng transform
      this.setTransform();

      event.preventDefault();
    }
  }

  private getDistance(touches: TouchList): number {
    const [touch1, touch2] = [touches[0], touches[1]];
    const deltaX = touch2.clientX - touch1.clientX;
    const deltaY = touch2.clientY - touch1.clientY;
    return Math.sqrt(deltaX * deltaX + deltaY * deltaY);
  }

  // false for down, true for up --> is reached limit
  private calculateScale(
    scrollDirection: boolean,
    zoomStep = this._zoomStep()
  ): boolean {
    scrollDirection
      ? (this._scale = Math.max(this.minScale(), this._scale / zoomStep))
      : (this._scale = Math.min(this.maxScale(), this._scale * zoomStep));

    return this._scale === this.minScale() || this._scale === this.maxScale();
  }

  private registerEventListeners(): void {
    const nativeElement = this._element.nativeElement;

    //Mouse events
    this._renderer.listen(nativeElement, 'mousedown', (event) =>
      this.onMouseDown(event)
    );
    this._renderer.listen(
      nativeElement,
      'mouseup',
      (event) => (this._panning = false)
    );
    this._renderer.listen(
      nativeElement,
      'mouseleave',
      (event) => (this._panning = false)
    );
    this._renderer.listen(nativeElement, 'mousemove', (event) =>
      this.onMouseMove(event)
    );
    //Touch events
    this._renderer.listen(nativeElement, 'touchstart', (event) => {
      if (event.touches.length === 2) {
        this.onTouchStart(event);
      } else {
        this.onMouseDown(event.touches[0]);
      }
    });
    this._renderer.listen(nativeElement, 'touchend', (event) => {
      if (event.touches.length !== 2) {
        this._initialDistance = null;
      }
      this._panning = false;
    });
    this._renderer.listen(nativeElement, 'touchmove', (event) => {
      if (event.touches.length === 2) {
        this.onTouchMove(event);
      } else {
        this.onMouseMove(event.touches[0]);
      }
    });
    //Wheel events
    this._renderer.listen(nativeElement, 'wheel', (event) =>
      this.onWheel(event)
    );
    //Double click events
    this._renderer.listen(nativeElement, 'dblclick', (event) =>
      this.onDoubleClick(event)
    );
  }
}
