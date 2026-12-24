import { computed, effect, inject, Injectable, signal } from '@angular/core';
import { StorageService } from './storage.service';
import { ENVIRONMENT, NAV_ITEMS, NAV_SHORTCUT_ITEMS } from '../tokens';
import { SelectionModel } from '@angular/cdk/collections';
import { NavItem, NavShortcut } from '../models/nav-item';
import { toSignal } from '@angular/core/rxjs-interop';
import { map, tap } from 'rxjs';
import { MatSidenavContent } from '@angular/material/sidenav';
import { ExtendedScrollToOptions } from '@angular/cdk/scrolling';

@Injectable({
  providedIn: 'root',
})
export class SidenavService {
  private readonly _storage = inject(StorageService);
  private readonly _defaultShortcuts =
    inject(NAV_SHORTCUT_ITEMS, { optional: true }) || [];
  private readonly _navItems = inject(NAV_ITEMS, { optional: true }) || [];

  readonly SHORTCUTS_KEY = `${inject(ENVIRONMENT).appName}/nav-shortcuts`;
  readonly COLLAPSE_KEY = `${inject(ENVIRONMENT).appName}/nav-collapsed`;

  private _shortcutsSelection = new SelectionModel<NavShortcut>(
    true,
    this._defaultShortcuts,
    true,
    (a: NavShortcut, b: NavShortcut) => a.label === b.label
  );

  readonly shortcuts = toSignal(
    this._shortcutsSelection.changed.pipe(
      map(() => this._shortcutsSelection.selected),
      tap((shortcuts) => this.setShortcutsToStorage(shortcuts))
    ),
    { initialValue: this._defaultShortcuts }
  );

  private readonly _isCollapsed = signal<boolean>(
    this._storage.getItem<boolean>(this.COLLAPSE_KEY) ?? true
  );
  get isCollapsed() {
    return this._isCollapsed.asReadonly();
  }

  private readonly _isLeftSideOpened = signal<boolean>(true);
  get isLeftSideOpened() {
    return this._isLeftSideOpened.asReadonly();
  }

  private readonly _isRightSideOpened = signal<boolean>(false);
  get isRightSideOpened() {
    return this._isRightSideOpened.asReadonly();
  }

  isLeftSideActive = computed(
    () => this.isLeftSideOpened() && !this.isCollapsed()
  );

  isOnlyOneNavActive = computed(
    () => this.isLeftSideActive() !== this.isRightSideOpened()
  );

  isTwoNavActive = computed(
    () =>
      this.isLeftSideActive() &&
      this.isLeftSideActive() == this.isRightSideOpened()
  );

  private _sidenavContent: MatSidenavContent;

  constructor() {
    const storedShortcuts = this._storage.getItem<NavShortcut[]>(
      this.SHORTCUTS_KEY
    );
    if (storedShortcuts) {
      this._shortcutsSelection.clear();
      this._shortcutsSelection.setSelection(
        ...storedShortcuts.map((shortcut) => this._withCurrentLabel(shortcut))
      );
    }

    effect(() => this._storage.setItem(this.COLLAPSE_KEY, this.isCollapsed()));
  }

  /** Lối tắt lưu trong storage giữ nhãn của lần ghim: lấy lại nhãn hiện tại theo ngôn ngữ đang dùng. */
  private _withCurrentLabel(shortcut: NavShortcut): NavShortcut {
    const current = this._navItems
      .flatMap((item: NavItem) => [item, ...(item.children ?? [])])
      .find((item) =>
        shortcut.routerLink
          ? item.routerLink === shortcut.routerLink
          : !item.routerLink && item.icon === shortcut.icon
      );

    return current ? { ...shortcut, label: current.label } : shortcut;
  }

  setSidenavContent(content: MatSidenavContent) {
    if (content) {
      this._sidenavContent = content;
    }
  }

  addNavItemToShortcuts(item: NavItem): void {
    this._shortcutsSelection.select({ ...item, isRemovable: true });
  }

  removeShortcut(shortcut: NavShortcut): void {
    this._shortcutsSelection.deselect(shortcut);
  }

  setShortcutsToStorage(shortcuts: NavShortcut[]): void {
    this._storage.setItem(this.SHORTCUTS_KEY, shortcuts);
  }

  collapse(): void {
    this._isCollapsed.set(true);
  }

  expand(): void {
    this._isCollapsed.set(false);
  }

  openLeftSide(): void {
    this._isLeftSideOpened.set(true);
  }

  closeLeftSide(): void {
    this._isLeftSideOpened.set(false);
  }

  openRightSide(): void {
    this._isRightSideOpened.set(true);
  }

  closeRightSide(): void {
    this._isRightSideOpened.set(false);
  }

  scrollTo(options: ExtendedScrollToOptions): void {
    this._sidenavContent.scrollTo(options);
  }
}
