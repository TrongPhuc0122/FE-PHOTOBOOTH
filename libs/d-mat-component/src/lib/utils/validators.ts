import { ValidatorFn, AbstractControl, FormControl } from "@angular/forms";
import { PhoneNumber, parsePhoneNumberWithError } from "libphonenumber-js";
import { NumericPipe } from "../pipes";

export const minValidator = (min: number): ValidatorFn => {
    return (control: AbstractControl): { [key: string]: any } | null => {
      const value = control.value;
      const parsedValue: number = NumericPipe.parseNumeric(value);
  
      return parsedValue < min
        ? { min: { requiredMin: min, actual: parsedValue } }
        : null;
    };
  };
  
  export const maxValidator = (max: number): ValidatorFn => {
    return (control: AbstractControl): { [key: string]: any } | null => {
      const value = control.value;
      const parsedValue: number = NumericPipe.parseNumeric(value);
  
      return parsedValue > max
        ? { max: { requiredMax: max, actual: parsedValue } }
        : null;
    };
  };
  
  export const emptyArrayValidator = (): ValidatorFn => {
    return (control: AbstractControl): { [key: string]: any } | null => {
      const array = control.value;
  
      return array?.length ? null : { emptyArray: true };
    };
  };
  
  export const phoneNumberValidator = (control: FormControl) => {
    const error = { validatePhoneNumber: true };
    let numberInstance: PhoneNumber;
  
    if (control.value) {
      try {
        numberInstance = parsePhoneNumberWithError(control.value);
      } catch (e) {
        return error;
      }
  
      if (numberInstance && !numberInstance.isValid()) {
        if (!control.touched) {
          control.markAsTouched();
        }
        return error;
      }
    }
    return null;
  };