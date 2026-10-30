import {
  MatDialog,
  MatDialogConfig,
  MatDialogRef,
} from '@angular/material/dialog';
import { Account, GroupRole } from '../models/account/account';
import { AccountForm } from '../components/account-form';
import { ComponentType } from '@angular/cdk/overlay';
import { CompanyAddress } from '../models/company/company-address';
import { AddressForm } from '../components/address-form';
import { BankAccount } from '../models/transaction/bank-account';
import { BankAccountForm } from '../components/bank-account-form';
import { BranchForm } from '../components/branch-form';
import { Branch } from '../models/company/branch';
import {
  Brand,
  Category,
  Position,
  Product,
} from '../models/product/product-detail';
import { BrandForm } from '../components/brand-form';
import { CategoryForm } from '../components/category-form';
import { Customer } from '../models/partner/customer';
import { CustomerForm } from '../components/customer-form';
import { DeliveryPartnerForm } from '../components/delivery-partner-form';
import { DeliveryPartner } from '../models/partner/delivery-partner';
import { FinanceFund } from '../models/transaction/finance-fund';
import { FinanceFundForm } from '../components/finance-fund-form';
import { Payment, PaymentType } from '../models/transaction/payment';
import { PaymentForm } from '../components/payment-form';
import { PaymentTypeForm } from '../components/payment-type-form';
import { PlatformChannelSettingsForm } from '../components/platform-channel-settings-form';
import { Channel } from '../models/online-sales/channel';
import { PositionForm } from '../components/position-form';
import { PriceType } from '../models/product/product-price';
import { PriceTypeForm } from '../components/price-type-form';
import { ProductForm } from '../components/product-form';
import { Receipt, ReceiptType } from '../models/transaction/receipt';
import { ReceiptForm } from '../components/receipt-form';
import { ReceiptTypeForm } from '../components/receipt-type-form';
import { InvoiceDetail } from '../models/transaction/invoice';
import { ReturnInvoice } from '../models/transaction/return-invoice';
import { ReturnInvoiceProductForm } from '../components/return-invoice-product-form';
import { ProductImport } from '../models/transaction/product-import';
import { ReturnImport } from '../models/transaction/return-import';
import { ReturnProductImportForm } from '../components/return-product-import-form';
import { RoleForm } from '../components/role-form';
import { SupplierForm } from '../components/supplier-form';
import { Supplier } from '../models/partner/supplier';
import { UserForm } from '../components/user-form';
import { Observable, of, switchMap } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { HttpContext } from '@angular/common/http';
import { SKIP_LOADING } from '@next/d-mat-component';

const DIALOG_POSITION = { top: '60px' };

export class DialogForm {
  static openAccountForm(
    this: MatDialog,
    data?: Account
  ): MatDialogRef<AccountForm, Account | undefined> {
    return DialogForm.openForm(this, AccountForm, data, { width: '448px' });
  }

  static openAddressForm(
    this: MatDialog,
    data?: CompanyAddress
  ): MatDialogRef<AddressForm, CompanyAddress | undefined> {
    return DialogForm.openForm(this, AddressForm, data);
  }

  static openBankAccountForm(
    this: MatDialog,
    data?: BankAccount
  ): MatDialogRef<BankAccountForm, BankAccount | undefined> {
    return DialogForm.openForm(this, BankAccountForm, data);
  }

  static openBranchForm(
    this: MatDialog,
    data?: Branch
  ): MatDialogRef<BranchForm, Branch | undefined> {
    return DialogForm.openForm(this, BranchForm, data);
  }

  static openBrandForm(
    this: MatDialog,
    data?: Brand
  ): MatDialogRef<BrandForm, Brand | undefined> {
    return DialogForm.openForm(this, BrandForm, data);
  }

  static openCategoryForm(
    this: MatDialog,
    data?: Category
  ): MatDialogRef<CategoryForm, Category | undefined> {
    return DialogForm.openForm(this, CategoryForm, data);
  }

  static openCustomerForm(
    this: MatDialog,
    data?: Customer
  ): MatDialogRef<CustomerForm, Customer | undefined> {
    return DialogForm.openForm(this, CustomerForm, data, {
      width: '768px',
      panelClass: ['md:!max-w-screen-md'],
    });
  }

  static openDeliveryPartnerForm(
    this: MatDialog,
    data?: DeliveryPartner
  ): MatDialogRef<DeliveryPartnerForm, DeliveryPartner | undefined> {
    return DialogForm.openForm(this, DeliveryPartnerForm, data);
  }

  static openFinanceFundForm(
    this: MatDialog,
    data?: FinanceFund
  ): MatDialogRef<FinanceFundForm, FinanceFund | 'removed' | undefined> {
    return DialogForm.openForm(this, FinanceFundForm, data);
  }

  static openPaymentForm(
    this: MatDialog
  ): MatDialogRef<PaymentForm, Payment | undefined> {
    return DialogForm.openForm(this, PaymentForm, undefined, {
      width: '768px',
      panelClass: ['md:!max-w-screen-md'],
    });
  }

  static openPaymentTypeForm(
    this: MatDialog,
    data?: PaymentType
  ): MatDialogRef<PaymentTypeForm, PaymentType | undefined> {
    return DialogForm.openForm(this, PaymentTypeForm, data);
  }

  static openChannelSettingsForm(
    this: MatDialog,
    data: Channel
  ): MatDialogRef<PlatformChannelSettingsForm, Channel | undefined> {
    return DialogForm.openForm(this, PlatformChannelSettingsForm, data);
  }

  static openPositionForm(
    this: MatDialog,
    data?: Position
  ): MatDialogRef<PositionForm, Position | undefined> {
    return DialogForm.openForm(this, PositionForm, data);
  }

  static openPriceTypeForm(
    this: MatDialog,
    data?: PriceType
  ): MatDialogRef<PriceTypeForm, PriceType | 'removed' | undefined> {
    return DialogForm.openForm(this, PriceTypeForm, data);
  }

  static openProductForm(
    this: MatDialog,
    data?: Product,
    isCombo: boolean = false
  ): MatDialogRef<ProductForm, Product | undefined> {
    return this.open(ProductForm, {
      position: DIALOG_POSITION,
      panelClass: ['md:!max-w-screen-md', 'sm:!max-w-screen-sm'],
      width: '768px',
      data: { isCombo, source: data },
    });
  }

  static openReceiptForm(
    this: MatDialog
  ): MatDialogRef<ReceiptForm, Receipt | undefined> {
    return DialogForm.openForm(this, ReceiptForm, undefined, {
      width: '768px',
      panelClass: ['md:!max-w-screen-md'],
    });
  }

  static openReceiptTypeForm(
    this: MatDialog,
    data?: ReceiptType
  ): MatDialogRef<ReceiptTypeForm, ReceiptType | undefined> {
    return DialogForm.openForm(this, ReceiptTypeForm, data);
  }

  static openReturnInvoiceProductForm(
    this: MatDialog,
    invoice: InvoiceDetail,
    data?: ReturnInvoice
  ): MatDialogRef<ReturnInvoiceProductForm, ReturnInvoice | undefined> {
    return this.open(ReturnInvoiceProductForm, {
      position: DIALOG_POSITION,
      panelClass: [
        'lg:!max-w-screen-lg',
        'md:!max-w-screen-md',
        'sm:!max-w-screen-sm',
      ],
      width: '1024px',
      data: { invoice, source: data },
    });
  }

  static openReturnImportForm(
    this: MatDialog,
    productImport: ProductImport,
    data?: ReturnImport
  ): MatDialogRef<ReturnProductImportForm, ReturnImport | undefined> {
    return this.open(ReturnProductImportForm, {
      position: DIALOG_POSITION,
      panelClass: [
        'lg:!max-w-screen-lg',
        'md:!max-w-screen-md',
        'sm:!max-w-screen-sm',
      ],
      width: '1024px',
      data: { productImport, source: data },
    });
  }

  static openRoleForm(
    this: MatDialog,
    data?: GroupRole,
    expandPanel: 'account' | 'role' | null = null
  ): MatDialogRef<RoleForm, GroupRole | undefined> {
    return this.open<RoleForm, any, GroupRole | undefined>(RoleForm, {
      position: DIALOG_POSITION,
      panelClass: ['md:!max-w-screen-md', 'sm:!max-w-screen-sm'],
      width: '768px',
      data: { source: data, expandPanel },
    });
  }

  static openSupplierForm(
    this: MatDialog,
    data?: Supplier
  ): MatDialogRef<SupplierForm, Supplier | undefined> {
    return DialogForm.openForm(this, SupplierForm, data, {
      width: '768px',
      panelClass: ['md:!max-w-screen-md'],
    });
  }

  static openUserForm(this: {
    matDialog: MatDialog;
    authService: AuthService;
  }): Observable<MatDialogRef<UserForm, undefined>> {
    return this.authService
      .getUser(new HttpContext().set(SKIP_LOADING, true))
      .pipe(
        switchMap((user) =>
          of(
            DialogForm.openForm<UserForm, any, undefined>(
              this.matDialog,
              UserForm,
              user,
              {
                panelClass: ['sm:!max-w-screen-sm'],
                width: '448px',
              }
            )
          )
        )
      );
  }

  private static openForm<TComponent, TData, TResult>(
    dialog: MatDialog,
    component: ComponentType<TComponent>,
    data?: TData,
    config?: MatDialogConfig
  ) {
    return dialog.open<TComponent, any, TResult>(component, {
      position: DIALOG_POSITION,
      ...config,
      data,
    });
  }
}
