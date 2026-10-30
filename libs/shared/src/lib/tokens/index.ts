import { HttpContextToken } from '@angular/common/http';
import { InjectionToken } from '@angular/core';
import { NavItem, NavShortcut } from '../models/nav-item';
import { FirebaseConfig } from '../models/firebase-config';
import { AuthService } from '../models/auth-service';

export const ERROR_MESSAGE = new HttpContextToken<string | null>(() => null);

export const FAILED_MESSAGE = new HttpContextToken<string | null>(() => null);

export const SUCCESS_MESSAGE = new HttpContextToken<string | null>(() => null);

export const ENABLE_ALERT = new HttpContextToken<boolean>(() => false);

export const ENABLE_ERROR_ALERT = new HttpContextToken<boolean>(() => true);

export const CACHE_EXPIRY = new HttpContextToken<number | null>(() => 2);

export const ENABLE_CACHE = new HttpContextToken<boolean>(() => true);

export const NAV_ITEMS = new InjectionToken<NavItem[]>('NAVIGATION_ITEMS');

export const NAV_SHORTCUT_ITEMS = new InjectionToken<NavShortcut[]>(
  'NAVIGATION_SHORTCUTS'
);

export const FIREBASE_CONFIG = new InjectionToken<FirebaseConfig>(
  'FIREBASE_CONFIG'
);

export const AUTH_SERVICE = new InjectionToken<AuthService>('AUTH_SERVICE');

export const ENVIRONMENT = new InjectionToken<{ appName: string }>(
  'ENVIRONMENT'
);
