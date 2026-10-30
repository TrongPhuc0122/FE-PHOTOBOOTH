import { inject, Injectable, signal } from '@angular/core';
import { StorageService } from '../services/storage.service';
import { DOCUMENT } from '@angular/common';

@Injectable({
  providedIn: 'root',
})
export class ThemeState {
  private readonly _document = inject(DOCUMENT);
  private readonly _storage = inject(StorageService);

  readonly darkMode = signal<boolean>(false);

  toggle(): void {
    this.darkMode.set(!this.darkMode());
    this._document.documentElement.classList.toggle('dark', this.darkMode());
    this._storage.setItem('dark-mode', this.darkMode());
  }

  setTheme(): void {
    const mode = this._storage.getItem('dark-mode') ?? false;
    mode ? this.darkMode.set(true) : void {};
    this._document.documentElement.classList.toggle('dark', this.darkMode());
  }
}
