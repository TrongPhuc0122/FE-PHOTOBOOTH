import { FormControl, ValidatorFn, AbstractControl } from '@angular/forms';

export const confirmationPasswordValidator = (
  refControl: FormControl
): ValidatorFn => {
  return (control: AbstractControl): { [key: string]: any } | null => {
    const value = control.value;
    if (value !== refControl.value) {
      return { invalidCompared: true };
    }
    return null;
  };
};

/** Độ dài tối đa của mã voucher (Shared/Constants/VoucherCodeFormat.cs ở backend). */
export const VOUCHER_CODE_MAX_LENGTH = 20;

/** Mã voucher chỉ gồm chữ số (giữ kiểu chuỗi để không mất số 0 ở đầu). */
export const voucherCodeValidator: ValidatorFn = (control: AbstractControl) => {
  const value = `${control.value ?? ''}`;
  return !value || /^[0-9]+$/.test(value) ? null : { digitsOnly: true };
};
