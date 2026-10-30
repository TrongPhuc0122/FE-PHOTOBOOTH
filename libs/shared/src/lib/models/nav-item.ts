import { UrlTree } from '@angular/router';
import { AuthOptions } from './auth-options';

export type NavItem = {
  label: string;
  icon?: string;
  classList?: string | string[];
  children?: NavItem[];
  routerLink?: string | any[] | UrlTree | null | undefined;
  authOptions?: AuthOptions;
};

export type NavShortcut = Omit<NavItem, 'children'> & { isRemovable: boolean }