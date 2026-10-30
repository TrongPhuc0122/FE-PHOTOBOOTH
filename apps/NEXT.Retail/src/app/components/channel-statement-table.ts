import { Component, inject } from '@angular/core';
import { PlatformChannelTable } from './platform-channel-table';
import { StatementTable } from './statement-table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AuthorizeDirective } from '@next.client/shared';
import { Channel } from '../models/online-sales/channel';
import { MatDialog } from '@angular/material/dialog';

@Component({
  selector: 'channel-statement-table',
  imports: [
    PlatformChannelTable,
    MatButtonModule,
    MatIconModule,
    AuthorizeDirective,
  ],
  template: `
    <platform-channel-table
      displaySearchBar="true"
      displayTotalValue="true"
      displayButtonAdd="false"
    >
      <ng-template #actionTemplate let-channel>
        <div class="flex justify-end">
          <button
            mat-button
            class="text-nowrap"
            aria-describedby="Open history button"
            (click)="openStatementTable(channel)"
            authBy="GetStatement"
          >
            <mat-icon>history</mat-icon>
            <span i18n="@@statement.title">Lịch sử quyết toán</span>
          </button>
        </div>
      </ng-template>
    </platform-channel-table>
  `,
  styles: [
    `
      :host {
        @apply flex flex-col h-full;
      }
    `,
  ],
})
export class ChannelStatementTable {
  private _matDialog = inject(MatDialog);

  openStatementTable(channel: Channel): void {
    this._matDialog.open(StatementTable, {
      position: { top: '60px' },
      panelClass: ['md:!max-w-3xl', 'sm:!max-w-2xl'],
      width: '768px',
      data: channel,
    });
  }
}
