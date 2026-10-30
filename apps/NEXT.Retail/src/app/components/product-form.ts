import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  LOCALE_ID,
  signal,
} from '@angular/core';
import { MatTabsModule } from '@angular/material/tabs';
import { MatFormFieldModule } from '@angular/material/form-field';
import {
  AbstractControl,
  FormArray,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { MatInputModule } from '@angular/material/input';
import { MatTooltipModule } from '@angular/material/tooltip';
import { delay, filter, map, of, startWith, switchMap } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatRadioModule } from '@angular/material/radio';
import { MatChipsModule } from '@angular/material/chips';
import { SelectionModel } from '@angular/cdk/collections';
import {
  ComponentProduct,
  Product,
  ProductImage,
  ProductStatus,
} from '../models/product/product-detail';
import { ProductService } from '../services/product.service';
import { MatMenuModule } from '@angular/material/menu';
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogModule,
  MatDialogRef,
  MatDialogTitle,
} from '@angular/material/dialog';
import { RouterModule } from '@angular/router';
import { Branch } from '../models/company/branch';
import {
  emptyArrayValidator,
  ImgFallbackDirective,
  minValidator,
  NumericDirective,
  NumericPipe,
  OptionDirective,
  PopoverDirective,
  SelectModule,
  ValidationMessages,
} from '@next/d-mat-component';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { SelectOptions } from '../utils/select-options';
import { AuthorizeDirective, ENABLE_ALERT, IOption } from '@next.client/shared';
import { DynamicSelectSearch } from './dynamic-select-search';
import { environment } from 'apps/NEXT.Retail/src/environments/environment.development';
import { HttpContext } from '@angular/common/http';
import { MatTableDataSource } from '@angular/material/table';
import {
  DColumn,
  DNotification,
  DNotificationType,
  DTableModule,
} from '@next.client/d-mat-kit';
import { DialogForm } from '../utils/dialog-form';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';

type UnitFormGroup = FormGroup<{
  name: FormControl<string>;
  ratio: FormControl<number | string>;
}>;

type ComponentFormGroup = FormGroup<{
  id: FormControl<number>;
  code: FormControl<string>;
  name: FormControl<string>;
  quantity: FormControl<number | string>;
}>;

type ProductFormGroup = FormGroup<{
  code: FormControl<string | null>;
  barCode: FormControl<string | null>;
  name: FormControl<string | null>;
  description: FormControl<string | null>;
  unitPrice: FormControl<string | number>;
  cost?: FormControl<string | number>;
  quantityBefore?: FormControl<number>;
  quantityAfter?: FormControl<string | number>;
  basicUnit: FormControl<string>;
  unitArray: FormArray<UnitFormGroup>;
  weight: FormControl<string | number>;
  weightUnit: FormControl<string>;
  note: FormControl<string | null>;
  categoryOption: FormControl<IOption | null>;
  brandOption: FormControl<IOption | null>;
  positionOption: FormControl<IOption | null>;
  isGlobal?: FormControl<boolean>;
  components?: FormArray<ComponentFormGroup>;
  images: FormControl<ProductImage[]>;
  status: FormControl<boolean>;
  branchIds?: FormControl<number[]>;
}>;

@Component({
  selector: 'product-form',
  imports: [
    MatDialogModule,
    MatTabsModule,
    MatFormFieldModule,
    ReactiveFormsModule,
    MatInputModule,
    ValidationMessages,
    ImgFallbackDirective,
    NumericDirective,
    MatTooltipModule,
    MatIconModule,
    MatButtonModule,
    MatRadioModule,
    MatChipsModule,
    MatMenuModule,
    PopoverDirective,
    DTableModule,
    RouterModule,
    MatSlideToggleModule,
    OptionDirective,
    MatDialogTitle,
    SelectModule,
    DynamicSelectSearch,
    AuthorizeDirective,
  ],
  template: `
    <div
      mat-dialog-title
      class="!text-xl !font-medium !text-[var(--mat-sys-primary)] w-fit"
    >
      {{ title() }}

      <button
        mat-icon-button
        class="scale-75 !absolute top-5 -right-5"
        (click)="switchToComboForm()"
      >
        <mat-icon class="text-[var(--mat-sys-primary)]">swap_horiz</mat-icon>
      </button>
    </div>

    <mat-dialog-content>
      <div class="w-full">
        <mat-tab-group
          mat-stretch-tabs="false"
          mat-align-tabs="start"
          class="mt-2"
          [class.error]="
            (formGroup.touched || componentOptionControl.touched) &&
            formGroup.invalid
          "
        >
          <mat-tab>
            <ng-template mat-tab-label>
              <span
                class="transition-all"
                [class]="
                  (formGroup.controls.name.touched ||
                    formGroup.controls.brandOption.touched ||
                    formGroup.controls.unitArray.touched) &&
                  (formGroup.controls.name.invalid ||
                    formGroup.controls.brandOption.invalid ||
                    formGroup.controls.unitArray.invalid)
                    ? 'text-[var(--mat-sys-error)]'
                    : ''
                "
                i18n="@@shared.label.info"
                >Thông tin</span
              >
            </ng-template>

            <form autocomplete="off" [formGroup]="formGroup">
              <section
                class="grid grid-cols-1 sm:grid-cols-[90px_2fr_1fr] sm:gap-6 gap-2 mt-3"
              >
                <div class="flex flex-col gap-2 justify-start">
                  <mat-form-field>
                    <mat-label i18n="@@product.label.code">Mã hàng</mat-label>
                    <input
                      matInput
                      formControlName="code"
                      i18n-placeholder="@@shared.placeholder.autoCode"
                      placeholder="Mã tự động"
                    />
                    <mat-error
                      d-validation-messages
                      i18n-label="@@product.label.code"
                      label="Mã hàng"
                    ></mat-error>
                  </mat-form-field>

                  <mat-form-field>
                    <mat-label i18n="@@shared.label.barcode">Mã vạch</mat-label>
                    <input matInput formControlName="barCode" />
                    <mat-error
                      d-validation-messages
                      i18n-label="@@shared.label.barcode"
                      label="Mã vạch"
                    ></mat-error>
                  </mat-form-field>

                  <mat-form-field>
                    <mat-label i18n="@@product.label.name">Tên hàng</mat-label>
                    <input matInput formControlName="name" />
                    <mat-error
                      d-validation-messages
                      i18n-label="@@product.label.name"
                      label="Tên hàng"
                    ></mat-error>
                  </mat-form-field>

                  <dynamic-select-search
                    class="w-full *:w-full"
                    [control]="formGroup.controls.categoryOption"
                    [options]="selectOptions.category"
                    [openFormFn]="openCategoryForm"
                    i18n-label="@@shared.label.category"
                    label="Nhóm hàng"
                    requriedRolesToMofidy="UpdateProduct"
                  ></dynamic-select-search>

                  <dynamic-select-search
                    class="w-full *:w-full"
                    [control]="formGroup.controls.brandOption"
                    [options]="selectOptions.brand"
                    [openFormFn]="openBrandForm"
                    i18n-label="@@shared.label.brand"
                    label="Thương hiệu"
                    requriedRolesToMofidy="UpdateProduct"
                  ></dynamic-select-search>

                  <dynamic-select-search
                    class="w-full *:w-full"
                    [control]="formGroup.controls.positionOption"
                    [options]="selectOptions.position"
                    [openFormFn]="openPositionForm"
                    i18n-label="@@shared.label.position"
                    label="Vị trí"
                    requriedRolesToMofidy="UpdateProduct"
                  ></dynamic-select-search>
                </div>

                <div class="flex flex-col gap-2 justify-start">
                  @if (!isComboForm()) {
                  <mat-form-field authBy="GetCost">
                    <mat-label i18n="@@product.label.cost">Giá vốn</mat-label>
                    <input matInput [formControl]="costControl" d-numeric />
                    <mat-error
                      d-validation-messages
                      i18n-label="@@product.label.cost"
                      label="Giá vốn"
                    ></mat-error>
                  </mat-form-field>
                  }

                  <mat-form-field>
                    <mat-label i18n="@@shared.label.sellingPrice"
                      >Giá bán</mat-label
                    >
                    <input matInput formControlName="unitPrice" d-numeric />
                    <mat-error
                      d-validation-messages
                      i18n-label="@@shared.label.sellingPrice"
                      label="Giá bán"
                    ></mat-error>
                  </mat-form-field>

                  @if (!isComboForm()) {
                  <mat-form-field>
                    <mat-label i18n="@@shared.label.stock">Tồn kho</mat-label>
                    <input
                      matInput
                      [formControl]="quantityAfterControl"
                      d-numeric
                    />
                    <div
                      matSuffix
                      i18n-matTooltip="@@shared.label.unit"
                      matTooltip="Đơn vị tính"
                      class="mt-[10px]"
                    >
                      <input
                        matInput
                        class="text-end !w-14 !pr-3"
                        [value]="formGroup.controls.basicUnit.value"
                        (click)="$event.stopPropagation()"
                        [matMenuTriggerFor]="unitPopover"
                        readonly=""
                      />
                    </div>
                    <mat-error
                      d-validation-messages
                      i18n-label="@@shared.label.stock"
                      label="Tồn kho"
                    ></mat-error>
                  </mat-form-field>
                  } @else {
                  <mat-form-field [matMenuTriggerFor]="unitPopover">
                    <mat-label i18n="@@shared.label.unit"
                      >Đơn vị tính</mat-label
                    >
                    <input
                      matInput
                      [value]="formGroup.controls.basicUnit.value"
                      readonly
                    />
                  </mat-form-field>
                  }
                  <mat-menu #unitPopover d-popover>
                    <div class="flex flex-col gap-2 m-2">
                      <mat-form-field>
                        <mat-label i18n="@@product.label.unit"
                          >Đơn vị cơ bản</mat-label
                        >
                        <input
                          matInput
                          [formControl]="formGroup.controls.basicUnit"
                        />
                      </mat-form-field>

                      @for (unit of formGroup.controls.unitArray.controls; track
                      $index) {
                      <form
                        formArrayName="unitArray"
                        class="flex flex-col gap-2"
                      >
                        <form
                          [formGroupName]="$index"
                          class="grid grid-cols-[1fr_1fr_40px] gap-2 items-start"
                        >
                          <mat-form-field class="max-w-28">
                            <mat-label i18n="@@product.label.unitName"
                              >Tên đơn vị</mat-label
                            >
                            <input matInput formControlName="name" />
                            <mat-error
                              d-validation-messages
                              i18n-label="@@product.label.unitName"
                              label="Tên đơn vị"
                            ></mat-error>
                          </mat-form-field>

                          <mat-form-field
                            class="max-w-28"
                            i18n-matTooltip="@@product.tooltip.unitRatio"
                            matTooltip="Tỉ lệ đơn vị / đơn vị cơ bản"
                          >
                            <mat-label i18n="@@product.label.unitRatio"
                              >Quy đổi</mat-label
                            >
                            <input matInput formControlName="ratio" d-numeric />
                            <mat-error
                              d-validation-messages
                              i18n-label="@@product.label.unitRatio"
                              label="Quy đổi"
                            ></mat-error>
                          </mat-form-field>
                          <button
                            mat-icon-button
                            class="scale-90 self-center"
                            type="button"
                            aria-describedby="Remove unit button"
                            (click)="removeUnit($index)"
                          >
                            <mat-icon>delete</mat-icon>
                          </button>
                        </form>
                      </form>
                      }

                      <button
                        mat-button
                        (click)="addUnit()"
                        aria-describedby="Add unit button"
                      >
                        <mat-icon>add</mat-icon>
                        <span i18n="@@product.button.addUnit"
                          >Thêm đơn vị tính</span
                        >
                      </button>
                    </div>
                  </mat-menu>

                  <mat-form-field>
                    <mat-label i18n="@@shared.label.weight"
                      >Khối lượng</mat-label
                    >
                    <input matInput formControlName="weight" d-numeric />
                    <div
                      matSuffix
                      i18n-matTooltip="@@shared.label.weightUnit"
                      matTooltip="Đơn vị khối lượng"
                      class="mt-[10px]"
                    >
                      <input
                        matInput
                        class="text-end !w-14 !pr-3"
                        formControlName="weightUnit"
                        (click)="$event.stopPropagation()"
                      />
                    </div>
                    <mat-error
                      d-validation-messages
                      i18n-label="@@shared.label.weight"
                      label="Khối lượng"
                    ></mat-error>
                  </mat-form-field>

                  @if (isEditing) {
                  <div class="mt-2">
                    <mat-slide-toggle
                      class="scale-75 -translate-x-4"
                      formControlName="status"
                    >
                      <span
                        class="text-xl font-medium text-nowrap pl-2"
                        [class]="
                          formGroup.controls.status.value
                            ? 'text-[var(--mat-sys-primary)]'
                            : 'text-[var(--mat-sys-error)]'
                        "
                        i18n="@@product.status.active"
                        >Hàng đang kinh doanh</span
                      >
                    </mat-slide-toggle>
                  </div>
                  }
                </div>

                <div
                  class="grid grid-cols-2 sm:grid-cols-1 gap-2 ml-2 order-last sm:order-first"
                >
                  @for (img of imagesValue(); track $index) {
                  <div
                    class="relative rounded-sm cursor-pointer border border-dashed border-[var(--mat-sys-outline-variant)] group"
                  >
                    <input
                      #inputImage
                      type="file"
                      class="hidden"
                      accept="image/*"
                      (change)="setImage($event, $index)"
                    />
                    <img
                      (click)="inputImage.click()"
                      class="w-full sm:max-w-20 aspect-square object-cover transition"
                      [class]="
                        img.url || img.image ? 'opacity-100' : 'opacity-80'
                      "
                      [src]="img.url"
                      d-fallback
                    />

                    @if (img.url) {
                    <button
                      type="button"
                      mat-icon-button
                      class="button-icon !absolute -top-2 -right-2 !bg-[var(--mat-sys-error)] dark:!bg-[var(--mat-sys-error-container)] text-white dark:text-[var(--mat-sys-error)]"
                      aria-describedby="Image remove button"
                      (click)="removeImage($index)"
                    >
                      <mat-icon>remove</mat-icon>
                    </button>

                    <button
                      type="button"
                      mat-icon-button
                      class="button-icon !absolute -bottom-2 -left-2 !bg-[var(--mat-sys-primary-container)] text-[var(--mat-sys-on-primary-container)]"
                      [class]="
                        imageSelection.isSelected($index) ? '!scale-75' : ''
                      "
                      (click)="imageSelection.toggle($index)"
                      aria-describedby="Image pin button"
                    >
                      <mat-icon>push_pin</mat-icon>
                    </button>
                    }
                  </div>
                  }
                </div>
              </section>
            </form>
          </mat-tab>

          @if (isComboForm()) {
          <mat-tab>
            <ng-template mat-tab-label>
              <span
                class="transition-all"
                [class]="
                  componentOptionControl.touched && componentArray.invalid
                    ? 'text-[var(--mat-sys-error)]'
                    : ''
                "
              >
                <span i18n="@@product.label.components">Thành phần</span>
              </span>
            </ng-template>

            <form class="flex flex-col mt-2" (submit)="$event.preventDefault()">
              <mat-form-field>
                <mat-icon matPrefix>search</mat-icon>
                <d-select-search
                  #productSelector
                  validatorKey="value"
                  filterKey="text"
                  [options]="selectOptions.product"
                  [formControl]="componentOptionControl"
                  [panelClass]="'!max-h-80'"
                  i18n-placeholder="@@product.placeholder.component"
                  placeholder="Chọn hàng hóa thành phần"
                  (selectionChange)="
                    addComponent($event); productSelector.value = null
                  "
                >
                  <article
                    *dOption="let option"
                    class="grid grid-cols-[70px_1fr] gap-x-1 items-center min-h-20 py-2 text-sm lg:text-base"
                  >
                    <img
                      class="max-w-14 max-h-14 rounded-sm"
                      [src]="option.ref.image?.url || ''"
                      d-fallback
                    />

                    <div class="flex flex-col justify-between">
                      <strong>{{ option.ref.name }}</strong>
                      <span class="text-[var(--mat-sys-primary)]">{{
                        option.ref.code
                      }}</span>
                    </div>
                  </article>
                </d-select-search>
                <mat-error
                  d-validation-messages
                  i18n="@@product.label.components"
                  label="Thành phần"
                ></mat-error>
              </mat-form-field>

              <d-table
                [columns]="columns()"
                [dataSource]="componentDataSource"
                class="max-h-45vh"
              >
                <tr *matNoDataRow>
                  <td [attr.colspan]="columns().length">
                    <div
                      class="text-[var(--mat-sys-outline)] flex flex-col gap-3 items-center justify-center mt-3"
                    >
                      <img
                        src="images/add-product.png"
                        class="max-w-11 cursor-pointer"
                        (click)="productSelector.openPanel()"
                      />

                      <p i18n="@@product.message.noComponentsFound">
                        Chưa có hàng hóa thành phần
                      </p>
                    </div>
                  </td>
                </tr>

                <ng-container
                  *dCellDef="'action'; let product; let index = dataIndex"
                  d-cell
                  tdClass="w-14"
                >
                  <button
                    mat-icon-button
                    class="scale-75"
                    type="button"
                    aria-describedby="Remove component product button"
                    (click)="removeComponent(product, index)"
                  >
                    <mat-icon>delete</mat-icon>
                  </button>
                </ng-container>

                <ng-container
                  *dCellDef="'position'; let index = dataIndex"
                  d-cell
                  tdClass="max-w-6"
                >
                  {{ index + 1 }}
                </ng-container>

                <a
                  *dCellDef="'code'; let product"
                  [routerLink]="['/product', 'list', product.code]"
                  class="text-[var(--mat-sys-primary)]"
                  target="_blank"
                  >{{ product.code }}</a
                >

                <mat-form-field
                  *dCellDef="'quantity'; let index = dataIndex"
                  class="*:!px-0 max-w-36"
                  aria-autocomplete="none"
                >
                  <button
                    (click)="updateComponentQuantity(index, -1)"
                    mat-icon-button
                    matPrefix
                    type="button"
                    class="scale-[0.6]"
                    aria-describedby="Decrease product quantity button"
                  >
                    <mat-icon>remove</mat-icon>
                  </button>

                  <input
                    matInput
                    d-numeric
                    [formControl]="componentArray.at(index).controls.quantity"
                    class="text-center !text-xs lg:!text-sm"
                  />

                  <button
                    (click)="updateComponentQuantity(index, 1)"
                    mat-icon-button
                    matSuffix
                    type="button"
                    class="scale-[0.6]"
                    aria-describedby="Increase product quantity button"
                  >
                    <mat-icon>add</mat-icon>
                  </button>
                </mat-form-field>
              </d-table>
            </form>
          </mat-tab>
          }

          <mat-tab
            i18n-label="@@product.label.noteAndDescription"
            label="Mô tả, ghi chú"
          >
            <form
              autocomplete="off"
              class="flex flex-col gap-2 mt-3"
              [formGroup]="formGroup"
            >
              <mat-form-field>
                <mat-label i18n="@@shared.label.description">Mô tả</mat-label>
                <textarea matInput formControlName="description"></textarea>
              </mat-form-field>

              <mat-form-field>
                <mat-label i18n="@@shared.label.note">Ghi chú</mat-label>
                <textarea matInput formControlName="note"></textarea>
              </mat-form-field>
            </form>
          </mat-tab>

          @if (!isEditing) {
          <mat-tab>
            <ng-template mat-tab-label>
              <span
                class="transition-all"
                [class]="
                  !isGlobalControl.value && !branchesSelection.hasValue()
                    ? 'text-[var(--mat-sys-error)]'
                    : ''
                "
                i18n="@@product.label.branches"
              >
                Chi nhánh kinh doanh
              </span>
            </ng-template>

            <mat-radio-group
              [value]="isGlobalControl.value"
              (change)="
                isGlobalControl.setValue($event.value);
                $event.value && branchesSelection.clear();
                $event.value && (branchSelectSearch.value = null)
              "
              aria-label="Select a branch option"
              class="grid grid-cols-[160px_1fr] items-start gap-y-4 mt-2 pb-1"
            >
              <mat-radio-button
                [value]="true"
                class="col-span-2"
                i18n="@@product.label.isGlobal"
              >
                Toàn hệ thống
              </mat-radio-button>

              <mat-radio-button [value]="false" i18n="@@shared.label.branch"
                >Chi nhánh</mat-radio-button
              >

              <mat-form-field>
                <d-select-search
                  #branchSelectSearch
                  filterKey="text"
                  validatorKey="value"
                  [options]="selectOptions.branch"
                  [disabled]="isGlobalControl.value"
                  i18n-placeholder="@@product.placeholder.branches"
                  placeholder="Chọn chi nhánh áp dụng"
                  (selectionChange)="branchesSelection.select($event)"
                ></d-select-search>

                <mat-chip-set aria-label="Branch selection">
                  @for (branch of branchesSelection.selected; track
                  branch.value) {
                  <mat-chip
                    class="!h-7 !ms-0 !me-1"
                    [removable]="true"
                    (removed)="branchesSelection.deselect(branch)"
                  >
                    {{ branch.text }}
                    <button
                      matChipRemove
                      [attr.aria-label]="'Remove ' + branch.text"
                    >
                      <mat-icon>cancel</mat-icon>
                    </button>
                  </mat-chip>
                  }
                </mat-chip-set>
              </mat-form-field>
            </mat-radio-group>
          </mat-tab>
          }
        </mat-tab-group>
      </div>
    </mat-dialog-content>

    <mat-dialog-actions>
      <!--prettier-ignore-->
      <button mat-button mat-dialog-close i18n="@@shared.label.close">Đóng</button>

      <button mat-button cdkFocusInitial class="success" (click)="submit()">
        <mat-icon>save</mat-icon>
        <span i18n="@@button.submit">Lưu</span>
      </button>
    </mat-dialog-actions>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [
    `
      mat-tab-group.error {
        --mdc-tab-active-indicator-color: var(--mat-sys-error);
        --mat-tab-active-hover-indicator-color: var(--mat-sys-error);
        --mat-tab-active-focus-indicator-color: var(--mat-sys-error);
      }

      mat-form-field {
        @apply w-full;
      }

      .button-icon {
        @apply flex justify-center items-center transition opacity-0 group-hover:opacity-100 z-10;

        mat-icon {
          @apply text-sm/6 text-[var(--mat-sys-on-primary)] dark:text-[var(--mat-sys-on-primary-container)];
        }

        --mdc-icon-button-state-layer-size: 20px;
      }
    `,
  ],
})
export class ProductForm {
  private _matDialogRef = inject(MatDialogRef);
  private _service = inject(ProductService);
  private _notification = inject(DNotification);
  private _numericPipe = new NumericPipe();
  readonly selectOptions = inject(SelectOptions);
  private _localeId = inject(LOCALE_ID);
  private _matDialog = inject(MatDialog);
  private _destroyRef = inject(DestroyRef);

  openBrandForm = DialogForm.openBrandForm.bind(this._matDialog);

  openCategoryForm = DialogForm.openCategoryForm.bind(this._matDialog);

  openPositionForm = DialogForm.openPositionForm.bind(this._matDialog);

  columns = signal<DColumn<ComponentProduct>[]>([
    {
      name: 'action',
      header: '',
    },
    {
      name: 'position',
      header: '#',
    },
    {
      name: 'code',
      header: $localize`:@@product.label.code:Mã hàng`,
    },
    {
      name: 'name',
      header: $localize`:@@product.label.componentName:Tên hàng thành phần`,
    },
    {
      name: 'quantity',
      header: $localize`:@@shared.label.quantity:Số lượng`,
    },
  ]);

  readonly sourceValue: Product | null;

  readonly isComboForm = signal<boolean>(false);

  get isEditing() {
    return !!this.sourceValue;
  }

  title = computed(() =>
    this.isEditing
      ? this.isComboForm()
        ? $localize`:@@product.combo.title.update:Sửa Combo`
        : $localize`:@@product.title.update:Sửa hàng hóa`
      : this.isComboForm()
      ? $localize`:@@product.combo.title.create:Thêm Combo`
      : $localize`:@@product.title.create:Thêm hàng hóa`
  );

  private get _defaultUnit() {
    return this._localeId === 'vi' ? 'cái' : 'unit';
  }

  //#region Form Controls
  costControl = new FormControl<number | string>(0, {
    nonNullable: true,
  });
  quantityBeforeControl = new FormControl<number>(0, { nonNullable: true });
  quantityAfterControl = new FormControl<number | string>(0, {
    nonNullable: true,
    validators: [minValidator(0)],
  });

  isGlobalControl = new FormControl(true, { nonNullable: true });

  componentOptionControl = new FormControl<IOption | null>(null);
  componentArray = new FormArray<
    FormGroup<{
      id: FormControl<number>;
      code: FormControl<string>;
      name: FormControl<string>;
      quantity: FormControl<number | string>;
    }>
  >(
    [],
    [
      emptyArrayValidator(),
      (control: AbstractControl): { [key: string]: any } | null => {
        const array = control.value || [];

        return array.reduce(
          (q: number, p: ComponentProduct) =>
            (q += NumericPipe.parseNumeric(p.quantity)),
          0
        ) > 1
          ? null
          : { quantity: true };
      },
    ]
  );
  formGroup: ProductFormGroup = new FormGroup({
    code: new FormControl('', [Validators.maxLength(50)]),
    barCode: new FormControl('', [Validators.maxLength(50)]),
    name: new FormControl('', [Validators.required]),
    description: new FormControl(''),
    unitPrice: new FormControl<number | string>(0, {
      nonNullable: true,
      validators: [minValidator(0)],
    }),
    basicUnit: new FormControl(this._defaultUnit, {
      nonNullable: true,
      validators: [minValidator(0)],
    }),
    unitArray: new FormArray<
      FormGroup<{
        name: FormControl<string>;
        ratio: FormControl<number | string>;
      }>
    >([]),
    weight: new FormControl<number | string>(0, {
      nonNullable: true,
      validators: [minValidator(0)],
    }),
    weightUnit: new FormControl('g', { nonNullable: true }),
    note: new FormControl(''),
    categoryOption: new FormControl<IOption | null>(null),
    brandOption: new FormControl<IOption | null>(null, [Validators.required]),
    positionOption: new FormControl<IOption | null>(null),
    images: new FormControl<ProductImage[]>(this.getEmptyImagesArray(), {
      nonNullable: true,
    }),
    status: new FormControl(true, { nonNullable: true }),
  });
  //#endregion

  branchesSelection = new SelectionModel<IOption<Branch>>(
    true,
    [],
    true,
    (a, b) => a.value === b.value
  );

  imageSelection = new SelectionModel<number>(
    false,
    [],
    true,
    (a, b) => a === b
  );

  pinnedImageIndex = toSignal(
    this.imageSelection.changed.pipe(
      map(() => this.imageSelection.selected[0] ?? -1)
    )
  );

  imagesValue = toSignal(
    this.formGroup.controls.images.valueChanges.pipe(
      startWith(this.formGroup.controls.images.value)
    )
  );

  componentDataSource = new MatTableDataSource<ComponentProduct>([]);

  constructor() {
    const { source, isCombo } = inject(MAT_DIALOG_DATA) as {
      source: Product | undefined;
      isCombo: boolean;
    };

    this.sourceValue = source || null;

    this.isComboForm.set(source?.isCombo ?? isCombo);

    if (source) this.setFormValue(source);

    this.configureFormReactiveChanges();
  }

  setImage(event: Event, index: number): void {
    const input = event.target as HTMLInputElement;
    const files = input.files as FileList;

    if (files.length > 0) {
      const file = files[0];
      const reader = new FileReader();

      reader.onload = (e: ProgressEvent<FileReader>) => {
        const base64 = e.target!.result as string;
        const imagesValue = [...this.formGroup.controls.images.value];
        imagesValue[index].setImage(base64);
        this.formGroup.controls.images.setValue(imagesValue);

        input.value = '';
      };

      reader.readAsDataURL(file);
    }
  }

  removeImage(index: number): void {
    const imagesValue = this.formGroup.controls.images.value;
    imagesValue[index] = new ProductImage();
    this.formGroup.controls.images.setValue(imagesValue);
  }

  addUnit(unit?: { name: string; ratio: number }): void {
    this.formGroup.controls.unitArray.push(
      new FormGroup({
        name: new FormControl<string>(unit?.name || '', {
          validators: [Validators.required],
          nonNullable: true,
        }),
        ratio: new FormControl<number | string>(unit?.ratio || 1, {
          validators: [Validators.required, minValidator(0.1)],
          nonNullable: true,
        }),
      })
    );
  }

  removeUnit(index: number): void {
    this.formGroup.controls.unitArray.removeAt(index);
  }

  addComponent(option: IOption<ComponentProduct> | null): void {
    if (option) {
      const components = this.componentDataSource.data;

      let index = components.findIndex((p) => p.id === option.value);
      if (index < 0) {
        this.componentArray.push(
          new FormGroup({
            id: new FormControl(option.value, {
              nonNullable: true,
            }),
            code: new FormControl(option.ref!.code, { nonNullable: true }),
            name: new FormControl(option.text, { nonNullable: true }),
            quantity: new FormControl<number | string>(1, {
              validators: [Validators.required, minValidator(0)],
              nonNullable: true,
            }),
          })
        );

        components.push(option.ref!);

        this.componentDataSource.data = components;
      } else {
        this.updateComponentQuantity(index, 1);
      }
    }
  }

  removeComponent(product: ComponentProduct, index: number): void {
    this.componentDataSource.data = this.componentDataSource.data.filter(
      (component) => component.id !== product.id
    );
    this.componentArray.removeAt(index);
  }

  updateComponentQuantity(index: number, delta: number): void {
    const control = this.componentArray.at(index).controls.quantity;
    let value = NumericPipe.parseNumeric(control.value || 0);
    value = Math.max(1, value + delta);
    control.setValue(this._numericPipe.transform(value));
  }

  switchToComboForm(): void {
    // If on add mode: can switch to both
    // Otherwise: only allow edit from normal to combo
    if (!this.isEditing || !this.isComboForm()) {
      this.isComboForm.set(!this.isComboForm());
    } else {
      this._notification.toast({
        type: DNotificationType.Warn,
        message: $localize`:@@product.message.switchToComboFormFailed:Không thể chỉnh sửa combo thành hàng hóa!`,
      });
    }
  }

  submit(): void {
    this.formGroup.updateValueAndValidity();

    if (!this.toastIfInValid() || this.formGroup.invalid)
      return this.formGroup.markAllAsTouched();

    const formValue = this.formGroup.getRawValue();

    const requestBody = {
      ...formValue,
      status: formValue.status ? ProductStatus.Active : ProductStatus.Inactive,
      categoryId: formValue.categoryOption?.value,
      brandId: formValue.brandOption?.value,
      positionId: formValue.positionOption?.value,
      weight: NumericPipe.parseNumeric(formValue.weight),
      unitPrice: NumericPipe.parseNumeric(formValue.unitPrice),
      units: formValue.unitArray
        .map(
          (unit: { name: string; ratio: number | string }) =>
            `${unit.name},${NumericPipe.parseNumeric(unit.ratio)}`
        )
        .join(';'),
      images: formValue.images
        .map((image, index) => ({
          ...image,
          pin: this.pinnedImageIndex() === index,
        }))
        .filter((image) => image.image || image.id),
      isCombo: this.isComboForm(),
      components: formValue.components?.map((product) => ({
        ...product,
        quantity: NumericPipe.parseNumeric(product.quantity),
      })),
      branchIds:
        this.isEditing || formValue.isGlobal
          ? undefined
          : this.branchesSelection.selected.map((o) => o.value),
    };

    const context = new HttpContext().set(ENABLE_ALERT, true);

    let response$;

    if (this.isEditing) {
      if (this.isComboForm()) {
        response$ = this._service.update(
          this.sourceValue!.id,
          { ...requestBody, components: requestBody.components! },
          context
        );
      } else {
        response$ = this._service.update(
          this.sourceValue!.id,
          {
            ...requestBody,
            cost: NumericPipe.parseNumeric(requestBody.cost || 0),
            quantityAfter: NumericPipe.parseNumeric(
              requestBody.quantityAfter || 0
            ),
            quantityBefore: requestBody.quantityBefore!,
          },
          context
        );
      }
    } else {
      if (this.isComboForm()) {
        response$ = this._service.create(
          {
            ...requestBody,
            components: requestBody.components!,
            isGlobal: !!requestBody.isGlobal,
          },
          context
        );
      } else {
        response$ = this._service.create(
          {
            ...requestBody,
            cost: NumericPipe.parseNumeric(requestBody.cost || 0),
            isGlobal: !!requestBody.isGlobal,
            quantityAfter: NumericPipe.parseNumeric(
              requestBody.quantityAfter || 0
            ),
          },
          context
        );
      }
    }

    response$.subscribe((response) =>
      this._matDialogRef.close(response || true)
    );
  }

  private toastIfInValid(): boolean {
    let valid = true;

    const errorMessages: string[] = [];

    const {
      name: nameControl,
      brandOption: brandOptionControl,
      unitArray: unitArrayControl,
    } = this.formGroup.controls;

    if (nameControl.invalid) {
      valid = false;
      errorMessages.push(
        $localize`:@@product.message.invalidName:Tên mặt hàng không hợp lệ`
      );
    }

    if (brandOptionControl.invalid) {
      valid = false;
      errorMessages.push(
        $localize`:@@product.message.invalidBrand:Vui lòng chọn thương hiệu cho mặt hàng`
      );
    }

    if (unitArrayControl.invalid) {
      valid = false;
      errorMessages.push(
        $localize`:@@product.message.invalidUnit:Đơn vị tính của mặt hàng không hợp lệ`
      );
    }

    if (this.isComboForm() && this.componentArray.hasError('emptyArray')) {
      valid = false;
      errorMessages.push(
        $localize`:@@product.message.invalidComponents:Vui lòng chọn hàng hóa thành phần cho combo!`
      );
    }

    if (this.isComboForm() && this.componentArray.hasError('quantity')) {
      valid = false;
      errorMessages.push(
        $localize`:@@product.message.invalidComboQuantity:Tổng số lượng sản phẩm của combo phải lớn hơn 1!`
      );
    }

    if (
      !this.isEditing &&
      !this.isGlobalControl.value &&
      !this.branchesSelection.hasValue()
    ) {
      valid = false;
      errorMessages.push(
        $localize`:@@product.message.branches:Vui lòng chọn chi nhánh cho hàng hóa!`
      );
    }

    errorMessages.forEach((message) =>
      this._notification.toast({
        type: DNotificationType.Error,
        message: message,
      })
    );

    return valid;
  }

  private getEmptyImagesArray(): ProductImage[] {
    return Array.from({ length: 4 }).map(() => new ProductImage());
  }

  private setFormValue(source: Product) {
    const editableImages = source.images.filter((image) =>
      image.url.includes(environment.apiUrl)
    );

    const imagesValue = Array.from({ length: 4 }).map(
      (_, index) => new ProductImage(editableImages[index])
    );

    this.imageSelection.select(imagesValue.findIndex((image) => image.pin));

    this.costControl.setValue(source.cost);
    this.quantityBeforeControl.setValue(source.quantity);
    this.quantityAfterControl.setValue(source.quantity);
    this.isGlobalControl.setValue(source.isGlobal);

    this.formGroup.setValue({
      code: source.code || null,
      barCode: source.barCode || null,
      name: source.name,
      description: source.description || null,
      unitPrice: source.unitPrice,
      note: source.note || null,
      basicUnit: source.basicUnit || this._defaultUnit,
      weight: source.weight || 0,
      weightUnit: source.weightUnit || 'g',
      status: source.status == ProductStatus.Active,
      categoryOption: source.category
        ? {
            value: source.category.id,
            text: source.category.name,
            ref: source.category,
          }
        : null,
      brandOption: source.brand
        ? {
            value: source.brand.id,
            text: source.brand.name,
            ref: source.brand,
          }
        : null,
      positionOption: source.position
        ? {
            value: source.position.id,
            text: source.position.name,
            ref: source.position,
          }
        : null,
      images: imagesValue,
      unitArray: [],
    });

    if (source?.components?.length) {
      this.componentDataSource.data = source.components;

      for (let component of source.components) {
        this.componentArray.push(
          new FormGroup({
            id: new FormControl(component.id, {
              nonNullable: true,
            }),
            code: new FormControl(component.code, { nonNullable: true }),
            name: new FormControl(component.name, { nonNullable: true }),
            quantity: new FormControl<number | string>(component.quantity, {
              validators: [Validators.required, minValidator(0)],
              nonNullable: true,
            }),
          })
        );
      }
    }

    if (source.units) {
      for (let unit of source.units.split(';')) {
        const [name, ratio] = unit.split(',');
        this.addUnit({
          name: name,
          ratio: NumericPipe.parseNumeric(ratio),
        });
      }
    }
  }

  private configureFormReactiveChanges() {
    const {
      weight: weightControl,
      unitPrice: unitPriceControl,
      weightUnit: weightUnitControl,
      basicUnit: basicUnitControl,
    } = this.formGroup.controls;

    this.fallbackControls(
      (value) => NumericPipe.parseNumeric(value) < 0,
      0,
      weightControl,
      unitPriceControl,
      this.quantityAfterControl,
      this.costControl
    );

    this.fallbackControls((value) => !value, 'g', weightUnitControl);

    this.fallbackControls(
      (value) => !value,
      this._defaultUnit,
      basicUnitControl
    );

    effect(() => {
      //Update combo
      if (this.isComboForm() && this.isEditing) {
        this.formGroup.addControl('components', this.componentArray);
        this.formGroup.removeControl('cost');
        this.formGroup.removeControl('quantityBefore');
        this.formGroup.removeControl('quantityAfter');
      }
      //Update regular product
      else if (!this.isComboForm() && this.isEditing) {
        this.formGroup.removeControl('components');
        this.formGroup.addControl('cost', this.costControl);
        this.formGroup.addControl('quantityBefore', this.quantityBeforeControl);
        this.formGroup.addControl('quantityAfter', this.quantityAfterControl);
      }
      //Create combo
      else if (this.isComboForm() && !this.isEditing) {
        this.formGroup.addControl('isGlobal', this.isGlobalControl);
        this.formGroup.addControl('components', this.componentArray);
        this.formGroup.removeControl('cost');
        this.formGroup.removeControl('quantityBefore');
        this.formGroup.removeControl('quantityAfter');
      }
      //Create regular product
      else {
        this.formGroup.addControl('isGlobal', this.isGlobalControl);
        this.formGroup.removeControl('components');
        this.formGroup.addControl('cost', this.costControl);
        this.formGroup.addControl('quantityBefore', this.quantityBeforeControl);
        this.formGroup.addControl('quantityAfter', this.quantityAfterControl);
      }
    });
  }

  private fallbackControls = (
    condition: (value: any) => boolean,
    fallbackValue: any,
    ...controls: AbstractControl[]
  ) => {
    for (let control of controls) {
      control.valueChanges
        .pipe(
          takeUntilDestroyed(this._destroyRef),
          filter((value) => condition(value)),
          switchMap((value) =>
            of(value).pipe(
              delay(1000),
              filter(() => !control.value)
            )
          )
        )
        .subscribe((value) =>
          control.patchValue(fallbackValue, { emitEvent: false })
        );
    }
  };
}
