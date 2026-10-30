import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { AccountService } from '../services/account.service';
import { MatButtonModule } from '@angular/material/button';
import { Account, GroupRole, Role } from '../models/account/account';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import {
  SKIP_LOADING,
  ValidationMessages,
} from '@next/d-mat-component';
import { map, Observable, Subscription } from 'rxjs';
import { SelectionModel } from '@angular/cdk/collections';
import { MatIconModule } from '@angular/material/icon';
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';
import { MatExpansionModule } from '@angular/material/expansion';
import {
  MatPaginator,
  PageEvent,
  MatPaginatorModule,
} from '@angular/material/paginator';
import { HttpContext } from '@angular/common/http';
import {
  MatCheckboxChange,
  MatCheckboxModule,
} from '@angular/material/checkbox';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatDivider } from '@angular/material/divider';
import {
  ENABLE_ALERT,
  PageResult,
  TableSearchBarComponent,
} from '@next.client/shared';
import {
  DColumn,
  DNotification,
  DNotificationType,
  DTableModule,
} from '@next.client/d-mat-kit';

@Component({
  selector: 'role-form',
  imports: [
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    ReactiveFormsModule,
    ValidationMessages,
    DTableModule,
    MatIconModule,
    MatDialogModule,
    MatExpansionModule,
    MatCheckboxModule,
    MatDivider,
    TableSearchBarComponent,
    MatPaginatorModule,
  ],
  template: `
    <h2
      mat-dialog-title
      class="!text-xl !font-medium !text-[var(--mat-sys-primary)]"
    >
      {{ title }}
    </h2>

    <mat-dialog-content>
      <form class="flex flex-col gap-2 py-2" [formGroup]="formGroup">
        <mat-form-field>
          <mat-label i18n="@@roles.label.name">Tên quyền</mat-label>
          <input matInput formControlName="name" />
          <mat-error
            d-validation-messages
            i18n-label="@@roles.label.name"
            label="Tên quyền"
          ></mat-error>
        </mat-form-field>

        <mat-form-field>
          <mat-label i18n="@@shared.label.description">Mô tả</mat-label>
          <textarea matInput formControlName="description"></textarea>
          <mat-error
            d-validation-messages
            i18n="@@shared.label.description"
            label="Mô tả"
          ></mat-error>
        </mat-form-field>

        <mat-accordion class="mt-4">
          <mat-expansion-panel
            class="!shadow-none border border-[var(--mat-sys-outline-variant)]"
            (opened)="expandPanel('account')"
            [expanded]="panelExpanded() === 'account'"
          >
            <mat-expansion-panel-header>
              <mat-panel-title i18n="@@roles.title.assignRoles"
                >Phân quyền tài khoản</mat-panel-title
              >
            </mat-expansion-panel-header>

            <table-search-bar
              (search)="fetchBySearchText($event)"
              class="block mb-2"
            ></table-search-bar>

            <d-table
              [columns]="accountColumns()"
              [dataSource]="accountDataSource()"
              trackBy="id"
            >
              <mat-checkbox
                *dHeaderCellDef="'checkbox'"
                [checked]="isAllAccountsInTableSelected()"
                (change)="
                  $event.checked
                    ? this.selectAllAccountInTable()
                    : this.deselectAllAccountInTable()
                "
              ></mat-checkbox>

              <mat-checkbox
                *dCellDef="'checkbox'; let account"
                [checked]="accountSelection.isSelected(account)"
                (change)="
                  $event.checked
                    ? accountSelection.select(account)
                    : accountSelection.deselect(account)
                "
              ></mat-checkbox>
            </d-table>

            <mat-paginator
              class="max-sm:mt-2"
              [pageSizeOptions]="[10, 25, 50, 100]"
              (page)="fetchByPage($event)"
            ></mat-paginator>
          </mat-expansion-panel>

          <mat-expansion-panel
            class="!shadow-none border border-[var(--mat-sys-outline-variant)]"
            (opened)="expandPanel('role')"
            [expanded]="panelExpanded() === 'role'"
          >
            <mat-expansion-panel-header>
              <mat-panel-title i18n="@@roles.title.permissions"
                >Xét quyền</mat-panel-title
              >
            </mat-expansion-panel-header>

            @for(module of roleModules(); track module.name) {
            <section class="my-2">
              <mat-checkbox
                class="!block align-middle mb-2"
                [checked]="module.checked()"
                (change)="selectAllPermissionsInModule($event, module)"
              >
                <span
                  class="font-medium text-[var(--mat-sys-outline)] text-lg"
                  >{{ module.name }}</span
                >
              </mat-checkbox>

              @for (role of module.roles; track role.id) {
              <mat-checkbox
                class="align-middle"
                [checked]="roleSelection.isSelected(role)"
                (change)="
                  $event.checked
                    ? roleSelection.select(role)
                    : roleSelection.deselect(role)
                "
              >
                {{ role.description }}
              </mat-checkbox>
              }
            </section>

            <mat-divider class="last:hidden"></mat-divider>
            }
          </mat-expansion-panel>
        </mat-accordion>
      </form>
    </mat-dialog-content>

    <mat-dialog-actions>
      <!--prettier-ignore-->
      <button mat-button mat-dialog-close i18n="@@shared.label.close">Đóng</button>

      <button
        class="success"
        mat-button
        cdkFocusInitial
        aria-describedby="Submit button"
        (click)="submit()"
      >
        <mat-icon>save</mat-icon>
        <span i18n="@@button.submit">Lưu</span>
      </button>
    </mat-dialog-actions>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RoleForm {
  private _service = inject(AccountService);
  private _matDialogRef = inject(MatDialogRef);
  private _notification = inject(DNotification);
  private _matPaginator = viewChild.required(MatPaginator);

  readonly sourceValue: GroupRole | null;

  get isEditing() {
    return !!this.sourceValue;
  }

  get title() {
    return this.isEditing
      ? $localize`:@@roles.title.update:Chỉnh sửa quyền`
      : $localize`:@@toles.title.create:Thêm quyền`;
  }

  formGroup = new FormBuilder().nonNullable.group({
    name: ['', Validators.required],
    description: ['', Validators.required],
  });

  accountColumns = signal<DColumn<Account>[]>([
    { name: 'checkbox', header: '' },
    {
      name: 'userName',
      header: $localize`:@@account.label.username:Tên tài khoản`,
    },
    {
      name: 'fullName',
      header: $localize`:@@account.label.fullName:Tên hiển thị`,
    },
  ]);

  accountDataSource = signal<Account[]>([]);

  private _fetchSubscription: Subscription | null = null;

  roleOptions = signal<Role[]>([]);

  roleModules = computed(() =>
    this.roleOptions()
      .reduce((modules: any[], role) => {
        const index = modules.findIndex((m: any) => m.name === role.module);

        if (index < 0) modules.push({ name: role.module, roles: [role] });
        else modules[index].roles.push(role);

        return modules;
      }, [])
      .map((module) => ({
        ...module,
        checked: computed(() =>
          module.roles.every(
            (role: Role) =>
              (this.selectedRoles() || []).findIndex((r) => r.id === role.id) >
              -1
          )
        ),
      }))
  );

  roleSelection = new SelectionModel<Role>(
    true,
    [],
    true,
    (a, b) => a.id === b.id
  );

  selectedRoles = toSignal(
    this.roleSelection.changed.pipe(map((_) => this.roleSelection.selected))
  );

  //#region Account Checkbox selection
  accountSelection = new SelectionModel<Account>(
    true,
    [],
    true,
    (a, b) => a.id === b.id
  );

  selectedAccounts = toSignal(
    this.accountSelection.changed.pipe(
      map((_) => this.accountSelection.selected)
    ),
    { initialValue: [] }
  );

  selectedAccountIds = computed(() =>
    this.selectedAccounts()?.map((a) => a.id)
  );

  isAllAccountsInTableSelected = computed(() => {
    const selectedIds = this.selectedAccountIds();

    return (
      this.accountDataSource().every((a) => selectedIds.includes(a.id)) &&
      !!this.accountDataSource().length
    );
  });
  //#endregion

  panelExpanded = signal<'account' | 'role' | null>(null);

  constructor() {
    const { source, expandPanel } = inject(MAT_DIALOG_DATA) as {
      source: GroupRole | undefined;
      expandPanel: 'account' | 'role' | null;
    };

    this.sourceValue = source || null;

    this.panelExpanded.set(expandPanel);

    if (source) this.setFormValue(source);
  }

  fetchByPage(event: PageEvent): void {
    this.fetchToTable(this._service.fetchByPage(event));
  }

  fetchBySearchText(query: string): void {
    this.fetchToTable(this._service.fetchBySearchText(query)!);
  }

  expandPanel(panel: 'account' | 'role'): void {
    this.panelExpanded.set(panel);
    if (panel === 'account')
      this.fetchToTable(
        this._service.fetch(new HttpContext().set(SKIP_LOADING, true))
      );
    else {
      this._service
        .fetchRoles(new HttpContext().set(SKIP_LOADING, true))
        .subscribe((response) => this.roleOptions.set(response));
    }
  }

  selectAllAccountInTable(): void {
    this.accountSelection.select(...this.accountDataSource());
  }

  deselectAllAccountInTable(): void {
    this.accountSelection.deselect(...this.accountDataSource());
  }

  selectAllPermissionsInModule(
    event: MatCheckboxChange,
    module: { roles: Role[] }
  ): void {
    event.checked
      ? this.roleSelection.select(...module.roles)
      : this.roleSelection.deselect(...module.roles);
  }

  submit(): void {
    if (this.formGroup.invalid) return this.formGroup.markAllAsTouched();

    if (!this.roleSelection.hasValue()) {
      this._notification.toast({
        type: DNotificationType.Error,
        message: $localize`:@@roles.message.invalidPermissions:Cần chọn ít nhất một lựa chọn trong Xét quyền`,
      });
      return;
    }

    const requestBody = {
      ...this.formGroup.getRawValue(),
      roleIds: this.roleSelection.selected.map((role) => role.id),
      userIds: this.selectedAccountIds(),
    };

    const context = new HttpContext().set(ENABLE_ALERT, true);

    const response$ = this.isEditing
      ? this._service.updateGroup(this.sourceValue!.id, requestBody, context)
      : this._service.createGroup(requestBody, context);

    response$.subscribe((response) => this._matDialogRef.close(response));
  }

  private fetchToTable(pageResult$: Observable<PageResult<Account>>): void {
    this._fetchSubscription?.unsubscribe();
    this._fetchSubscription = pageResult$.subscribe({
      next: (pageResult) => {
        this.accountDataSource.set(pageResult.data);
        this._matPaginator().length = pageResult.totalCount;
        this._matPaginator().pageIndex = pageResult.index;
        this._matPaginator().pageSize = pageResult.pageSize;
      },
    });
  }

  private setFormValue(source: GroupRole) {
    this.formGroup.setValue({
      name: source.name,
      description: source.description,
    });
    this.accountSelection.select(...(source.users || []));
    this.roleSelection.select(...(source.roles || []));
  }
}
