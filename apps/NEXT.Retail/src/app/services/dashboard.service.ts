import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { computed, inject, Injectable, Signal, signal } from '@angular/core';
import { StorageService } from '@next.client/shared';
import { DASHBOARD_SECTIONS } from '../utils/constants';

export enum DashboardSection {
  RevenueChart = 'revenue-chart',
  TopProductChart = 'top-product-chart',
  RevenueReportTable = 'revenue-report-table',
  ChannelRevenueChart = 'channel-revenue-chart',
  BrandReportChart = 'brand-report-chart',
  CapitalReportTable = 'capital-report-table',
}

@Injectable({
  providedIn: 'root',
})
export class DashboardService {
  private readonly trigger = signal<number>(0);
  private readonly _storage = inject(StorageService);

  private _scrollTarget = signal<{
    section: DashboardSection;
    data: any;
  } | null>(null);

  rerenderSections(): void {
    this.trigger.set(this.trigger() + 1);
  }

  navigateToSection(section: DashboardSection, data?: any): void {
    this._scrollTarget.set({ section, data });
    //Reset the target
    setTimeout(() => this._scrollTarget.set(null), 300);
  }

  get navigationTarget() {
    return computed(() => this._scrollTarget());
  }

  get rerenderEmitter(): Signal<number> {
    return computed(() => this.trigger());
  }

  get sections(): string[] | null {
    return this._storage.getItem<string[]>(DASHBOARD_SECTIONS);
  }

  repositionSections(event: CdkDragDrop<string[]>, sections: string[]): void {
    moveItemInArray(sections, event.previousIndex, event.currentIndex);

    this._storage.setItem(DASHBOARD_SECTIONS, sections);

    this.rerenderSections();
  }
}
