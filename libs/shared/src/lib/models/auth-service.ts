import { Signal } from '@angular/core';

export interface AuthService {
  user: Signal<{ id: string; username: string; fullName: string } | null>;
  permissions: Signal<string[]>;
}
