import {
  Component,
  computed,
  inject,
  LOCALE_ID,
  signal,
  viewChild,
} from '@angular/core';
import {
  FileType,
  FileUploaderComponent,
  NumericPipe,
  readExcelFile,
} from '@next/d-mat-component';
import {
  MatDialogModule,
  MatDialogRef,
  MatDialogTitle,
} from '@angular/material/dialog';
import { MatStepper, MatStepperModule } from '@angular/material/stepper';
import { AuthService } from '../services/auth.service';
import FileSaver from 'file-saver';
import { IExcelUploadMapper } from 'libs/d-mat-component/src/lib/models/excel-upload-mapper';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ProductService } from '../services/product.service';
import { coerceBooleanProperty } from '@angular/cdk/coercion';
import { ENABLE_ALERT } from '@next.client/shared';
import { HttpContext } from '@angular/common/http';
import {
  ContextualValue,
  DCellContext,
  DColumn,
  DNotification,
  DNotificationType,
  DTableModule,
} from '@next.client/d-mat-kit';
import { MatTableDataSource } from '@angular/material/table';

type Product = {
  name: string;
  code?: string;
  barCode?: string;
  description?: string;
  quantity?: number;
  unitPrice?: number;
  cost?: number;
  brand?: string;
  category?: string;
  note?: string;
  basicUnit?: string;
  position?: string;
  isGlobal: boolean;
  weight?: number;
  weightUnit?: string;
};

@Component({
  selector: 'product-file-import',
  imports: [
    FileUploaderComponent,
    MatDialogModule,
    MatDialogTitle,
    MatStepperModule,
    DTableModule,
    NumericPipe,
    MatButtonModule,
    MatIconModule,
  ],
  template: `
    <h2 mat-dialog-title>
      <span
        class="!text-xl !font-medium !text-[var(--mat-sys-primary)]"
        i18n="@@product.title.import"
      >
        Nhập hàng hóa từ file dữ liệu
      </span>
      <span class="!text-sm">
        <span i18n="@@product.label.download" class="after:content-[':'] mr-1"
          >Tải về file mẫu</span
        >
        <a
          (click)="downloadTemplate()"
          class="text-[var(--mat-sys-primary)] underline cursor-pointer"
          >Excel file
        </a>
      </span>
    </h2>

    <mat-dialog-content>
      <mat-stepper class="odd:*:first:*:first:*:!h-14">
        <mat-step i18n-label="@@shared.label.uploadFile" label="Nhập file">
          <div class="mt-2">
            <!-- prettier-ignore -->
            <p class="caution" i18n="@@product.message.onlyRegularProduct">Chỉ có thể nhập các hàng hóa bình thường, không phải combo</p>
            <!-- prettier-ignore -->
            <p class="caution" i18n="@@product.message.requiredColumns">Các cột dữ liệu màu đỏ là cột yêu cầu bắt buộc</p>
            <!-- prettier-ignore -->
            <p class="caution" i18n="@@product.message.fallbackBranches">Nếu cột <strong>TOÀN CHI NHÁNH</strong> không được chọn thì sẽ mặc định được tính vào chi nhánh hiện tại ({{ currentBranch()?.name || '' }})</p>
            <!-- prettier-ignore -->
            <p class="caution" i18n="@@product.message.matchColumns">Các cột <strong>NHÃN HÀNG, PHÂN LOẠI, VỊ TRÍ</strong> cần được điền giống hoàn toàn như các thông tin tương ứng trên phần mềm</p>
          </div>
          <d-file-uploader
            [allowDuplicate]="true"
            [multiple]="false"
            [accept]="[FileType.Excel, FileType.Csv]"
            [class]="'!w-auto !m-0 !rounded-3xl h-72'"
            (valueChange)="readFile($event)"
            (duplicate)="toastInvalidFiles('duplicate', $event)"
            (fileRejected)="toastInvalidFiles('reject', $event)"
            (selectedNone)="toastInvalidFiles('selected-none')"
          ></d-file-uploader>
        </mat-step>

        <mat-step i18n-label="@@shared.label.check" label="Kiểm tra">
          <div class="mt-2">
            <d-table [columns]="columns()" [dataSource]="readData">
              <tr *matNoDataRow>
                <td [attr.colspan]="columns().length" class="text-center">
                  <p
                    class="my-4 text-[var(--mat-sys-outline-variant)]"
                    i18n="@@product.message.noProductFound"
                  >
                    Chưa có dữ liệu hàng hóa từ file nhập
                  </p>
                </td>
              </tr>

              <ng-container
                *dCellDef="'name'; let product"
                d-cell
                [tdClass]="invalidCellClass"
              >
                {{ product.name || '--' }}
              </ng-container>

              <ng-container
                *dCellDef="'brand'; let product"
                d-cell
                [tdClass]="invalidCellClass"
              >
                {{ product.brand || '--' }}
              </ng-container>

              <span *dCellDef="'quantity'; let product">
                {{
                  product.quantity != null && product.quantity != ''
                    ? (product.quantity | numeric)
                    : '--'
                }}
              </span>

              <span *dCellDef="'weight'; let product">
                {{
                  product.weight != null && product.weight != ''
                    ? (product.weight | numeric)
                    : '--'
                }}
              </span>

              <span *dCellDef="'unitPrice'; let product">
                {{
                  product.unitPrice != null && product.unitPrice != ''
                    ? (product.unitPrice | numeric)
                    : '--'
                }}
              </span>

              <span *dCellDef="'cost'; let product">
                {{
                  product.cost != null && product.cost != ''
                    ? (product.cost | numeric)
                    : '--'
                }}
              </span>
            </d-table>
          </div>
        </mat-step>
      </mat-stepper>
    </mat-dialog-content>

    <mat-dialog-actions>
      <!--prettier-ignore-->
      <button mat-button mat-dialog-close i18n="@@shared.label.close">Đóng</button>

      <button
        cdkFocusInitial
        mat-button
        aria-describedby="Submit button"
        class="success"
        [disabled]="!readData.data.length"
        (click)="submit()"
      >
        <mat-icon>save</mat-icon>
        <span i18n="@@product.button.import">Xác nhận dữ liệu</span>
      </button>
    </mat-dialog-actions>
  `,
  styles: [
    `
      .caution {
        @apply before:content-['(*)'] before:mr-1 before:text-[var(--mat-sys-error)] before:inline-block text-base text-[var(--mat-sys-on-surface-variant)] last:mb-4;
      }
    `,
  ],
})
export class ProductFileImport {
  private _matDialogRef = inject(MatDialogRef);
  private _user = inject(AuthService).user;
  private _matStepper = viewChild.required(MatStepper);
  private _service = inject(ProductService);
  private _notification = inject(DNotification);
  private _localeId = inject(LOCALE_ID);

  currentBranch = computed(() => this._user()?.branch);

  FileType = FileType;

  private readonly _mapper: IExcelUploadMapper<Product> = {
    headerMapper:
      this._localeId === 'vi'
        ? {
            TÊN: 'name',
            MÃ: 'code',
            'MÃ VẠCH': 'barCode',
            'TOÀN CHI NHÁNH': 'isGlobal',
            'ĐƠN VỊ TÍNH': 'basicUnit',
            'SỐ LƯỢNG': 'quantity',
            'GIÁ VỐN': 'cost',
            'GIÁ BÁN': 'unitPrice',
            'CÂN NẶNG': 'weight',
            'ĐƠN VỊ KHỐI LƯỢNG': 'weightUnit',
            'NHÃN HÀNG': 'brand',
            'PHÂN LOẠI': 'category',
            'VỊ TRÍ': 'position',
            'MÔ TẢ': 'description',
            'GHI CHÚ': 'note',
          }
        : {
            NAME: 'name',
            CODE: 'code',
            BARCODE: 'barCode',
            'APPLY ACROSS BRANCHES': 'isGlobal',
            'BASIC UNIT': 'basicUnit',
            QUANTITY: 'quantity',
            COST: 'cost',
            'UNIT PRICE': 'unitPrice',
            WEIGHT: 'weight',
            'WEIGHT UNIT': 'weightUnit',
            BRAND: 'brand',
            CATEGORY: 'category',
            POSITION: 'position',
            DESCRIPTION: 'description',
            NOTE: 'note',
          },
    dataMapper: {
      barCode: (v: string) => (v ? `${v}` : ''),
      basicUnit: (v: string) =>
        v.toLowerCase() ?? this._localeId === 'vi' ? 'cái' : 'unit',
      quantity: (v: string | number) =>
        v != null && v !== '' ? NumericPipe.parseNumeric(v) : undefined,
      cost: (v: string | number) =>
        v != null && v !== '' ? NumericPipe.parseNumeric(v) : undefined,
      unitPrice: (v: string | number) =>
        v != null && v !== '' ? NumericPipe.parseNumeric(v) : undefined,
      weight: (v: string | number) =>
        v != null && v !== '' ? NumericPipe.parseNumeric(v) : undefined,
      weightUnit: (v: string) => v || 'g',
      isGlobal: (v: boolean | string) => coerceBooleanProperty(v),
      position: (v: string) => v,
      description: (v: string) => v,
      note: (v: string) => v,
    },
    requiredKeys: ['name', 'brand'],
  };

  invalidCellClass = new ContextualValue((context: DCellContext<Product>) =>
    !context.$implicit.name || !context.$implicit.brand
      ? '!bg-[var(--mat-sys-error-container)]'
      : ''
  );

  readData = new MatTableDataSource<Product>([]);

  columns = signal<DColumn<Product>[]>([
    {
      name: 'name',
      header: $localize`:@@product.label.name:Tên hàng`,
    },
    {
      name: 'code',
      header: $localize`:@@product.label.code:Mã hàng`,
      dataAccessor: (data) => data.code || '--',
    },
    {
      name: 'barCode',
      header: $localize`:@@shared.label.barcode:Mã vạch`,
      dataAccessor: (data) => data.barCode || '--',
    },
    {
      name: 'quantity',
      header: $localize`:@@shared.label.stock:Tồn kho`,
    },
    {
      name: 'basicUnit',
      header: $localize`:@@shared.label.unit:Đơn vị tính`,
    },
    {
      name: 'weight',
      header: $localize`:@@shared.label.weight:Khối lượng`,
    },
    {
      name: 'weightUnit',
      header: $localize`:@@shared.label.weightUnit:Đơn vị khối lượng`,
    },
    {
      name: 'unitPrice',
      header: $localize`:@@shared.label.sellingPrice:Giá bán`,
    },
    {
      name: 'cost',
      header: $localize`:@@product.label.cost:Giá vốn`,
    },
    {
      name: 'isGlobal',
      header: $localize`:@@shared.label.branches:Chi nhánh`,
      dataAccessor: (data) =>
        data.isGlobal
          ? $localize`:@@shared.placeholder.allBranches:Tất cả chi nhánh`
          : this.currentBranch()?.name || '--',
    },
    {
      name: 'brand',
      header: $localize`:@@shared.label.brand:Thương hiệu`,
    },
    {
      name: 'category',
      header: $localize`:@@shared.label.category:Nhóm hàng`,
      dataAccessor: (data) => data.category || '--',
    },
    {
      name: 'position',
      header: $localize`:@@shared.label.position:Vị trí`,
      dataAccessor: (data) => data.position || '--',
    },
    {
      name: 'description',
      header: $localize`:@@shared.label.description:Mô tả`,
      dataAccessor: (data) => data.description || '--',
    },
    {
      name: 'note',
      header: $localize`:@@shared.label.note:Ghi chú`,
      dataAccessor: (data) => data.note || '--',
    },
  ]);

  readFile(files: File[]) {
    if (files.length) {
      let invalid = false;

      readExcelFile<Product>(
        files[files.length - 1],
        {
          mapper: this._mapper,
        },
        (error) => {
          this._notification.notify({
            type: DNotificationType.Error,
            message: $localize`:@@product.message.uploadFileError:Xảy ra lỗi khi tải file dữ liệu lên\n${JSON.stringify(
              error
            )}`,
          });

          invalid = true;
        },
        (value: any, key: string, index: number) => {
          this._notification.notify({
            type: DNotificationType.Error,
            message: $localize`:@@product.message.keyNotFound:Không tìm thấy dữ liệu *${key}* ở hàng ${
              index + 1
            } trong file dữ liệu\n${JSON.stringify(value)}`,
          });

          invalid = true;
        }
      ).subscribe((items: (Product | undefined)[]) => {
        if (invalid) return;

        items = items.filter((i) => i);

        this._matStepper().next();
        setTimeout(() => {
          this.readData.data = items as Product[];
        }, 0);
      });
    }
  }

  submit(): void {
    this._service
      .createList(this.readData.data, new HttpContext().set(ENABLE_ALERT, true))
      .subscribe(() => this._matDialogRef.close(true));
  }

  downloadTemplate() {
    FileSaver.saveAs(
      'templates/ProductImport(' + this._localeId + ').xlsx',
      'Product.xlsx'
    );
  }

  toastInvalidFiles(
    validator: 'duplicate' | 'selected-none' | 'reject',
    files?: File[]
  ): void {
    this._notification.toast({
      type: DNotificationType.Error,
      message:
        validator === 'duplicate'
          ? //prettier-ignore
            $localize`:@@shared.message.duplicatedFiles:Tệp *${files!.map((f) => f.name).join(', ')}* đã được tải lên trước đó!`
          : validator === 'selected-none'
          ? $localize`:@@shared.message.noneFileSelected:Không có tệp nào được tải lên!`
          : //prettier-ignore
            $localize`:@@shared.message.filesNotSupported:Không hỗ trợ tệp *${files!.map((f) => f.name).join(', ')}*!`,
    });
  }
}
