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
