import { Directive, HostListener } from '@angular/core';

enum ScannerMode {
  Unknown = 0,
  AltCode = 1,
  Direct = 2,
}

@Directive({
  selector: '[scannable]',
})
export abstract class ScanPageDirective {
  private _isScanning: boolean = false;
  private _code: string = '';
  private _timeoutId: any;

  private _isAltPressed: boolean = false;
  private _altCode: string = '';

  private _scannerMode: ScannerMode = ScannerMode.Unknown;
  private _scanModeDetected: boolean = false;

  @HostListener('window:keydown', ['$event'])
  handleKeyDown(event: KeyboardEvent) {
    const tagName = (event.target as HTMLElement).tagName.toLowerCase();
    if (tagName === 'input' || tagName === 'textarea') return;

    if (
      tagName === 'button' &&
      !(event.target as HTMLElement).hasAttribute('mat-dialog-close')
    ) {
      //Unfocus button to continue scan and preventDefault to avoid button click behavior
      (event.target as HTMLElement).blur();
      event.preventDefault();
      return;
    }

    if (this._timeoutId) {
      clearTimeout(this._timeoutId);
    }

    this._timeoutId = setTimeout(() => this.resetScanState(), 100);

    if (!this._scanModeDetected && !this._isScanning) {
      this.detectScannerMode(event);
    }

    if (this._scanModeDetected && this._scannerMode === ScannerMode.AltCode) {
      if (event.key === 'Alt') {
        this.handleAltKey();
      }

      if (this._isAltPressed && /^\d$/.test(event.key)) {
        this.accumulateAltKeyCode(event);
        return;
      }
    }

    if (this._scanModeDetected && this._scannerMode === ScannerMode.Direct) {
      this.accumulateRegularKeyCode(event);
    }
  }

  @HostListener('window:keydown.enter', ['$event'])
  handleEnter(event: KeyboardEvent) {
    if (this._isScanning) {
      if (this._scannerMode === ScannerMode.AltCode) {
        this._code = this._altCode.split('Alt').reduce((computedCode, code) => {
          const charCode = parseInt(code, 10);
          if (charCode >= 32 && charCode <= 126) {
            const character = String.fromCharCode(charCode);
            computedCode += character;
          }

          return computedCode;
        }, '');
      }

      this.onScan(this._code);
      this.resetScanState();
    }
  }

  abstract onScan(code: string): void;

  private resetScanState(): void {
    this._code = '';
    this._isScanning = false;
    this._isAltPressed = false;
    this._altCode = '';

    this._scanModeDetected = false;
    this._scannerMode = ScannerMode.Unknown;

    if (this._timeoutId) {
      clearTimeout(this._timeoutId);
      this._timeoutId = null;
    }
  }

  private detectScannerMode(event: KeyboardEvent): void {
    this._scanModeDetected = true;

    if (event.key === 'Alt') {
      this._scannerMode = ScannerMode.AltCode;
      return;
    }

    if (/^[a-zA-Z0-9_'-.]$/.test(event.key)) {
      this._scannerMode = ScannerMode.Direct;
      return;
    }

    this._scannerMode = ScannerMode.Unknown;
    this._scanModeDetected = false;
  }

  private handleAltKey(): void {
    this._isAltPressed = true;
    this._altCode += 'Alt';

    if (!this._isScanning) {
      this._isScanning = true;
    }
  }

  private accumulateAltKeyCode(event: KeyboardEvent): void {
    this._altCode += event.key;
  }

  private accumulateRegularKeyCode(event: KeyboardEvent): void {
    if (/^[a-zA-Z0-9_'-.]$/.test(event.key)) {
      this._code += event.key;

      if (!this._isScanning) {
        this._isScanning = true;
      }
    }
  }
}
