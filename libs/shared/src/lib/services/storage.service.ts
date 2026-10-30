import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class StorageService {

  private readonly _storage = localStorage;

  setItem(key: string, value: any): void {
    this._storage.setItem(key, JSON.stringify(value));
  }

  getItem<T>(key: string): T | null {
    const storedValue = this._storage.getItem(key);
    return storedValue ? (JSON.parse(storedValue) as T) : null;
  }

  removeItem(key: string): void {
    this._storage.removeItem(key);
  }
}
