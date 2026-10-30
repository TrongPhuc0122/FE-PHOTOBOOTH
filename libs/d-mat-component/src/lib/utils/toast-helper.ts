import { Injectable, signal } from '@angular/core';
import { IToastOption } from '../models/toast-option';

@Injectable({
  providedIn: 'root',
})
export class ToastHelper {
  readonly toastQueue = signal<IToastOption[]>([]);

  toast(option: IToastOption): void {
    const toastId = new Date().getTime();
    this.toastQueue.update((queue) => [...queue, { ...option, id: toastId }]);
    setTimeout(() => this.removeToast(toastId), 5000 + 1300 + 1000);
  }

  clearToast(): void {
    this.toastQueue.set([]);
  }

  removeToast(id: number): void {
    this.toastQueue.update((queue) => [
      ...queue.filter((t) => (t as any).id !== id),
    ]);
  }
}
