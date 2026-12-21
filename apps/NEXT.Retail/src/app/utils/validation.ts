import { ValidationToken } from '@next/d-mat-component';

export const VALIDATION: ValidationToken[] = [
  {
    pattern: /^[a-zA-Z0-9._%+-]+@([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}$/,
    errorMessage: $localize`:@@validation.message.patternEmail:phải có kí tự '@' và ít nhất 2 kí tự cho tên miền sau '.' (.com, .org, .net, etc).`,
  },
  {
    pattern: /(?=.*[A-Z])/,
    errorMessage: $localize`:@@validation.message.uppercase:phải có ít nhất một kí tự in hoa.`,
  },
  {
    pattern: /(?=.*[a-z])/,
    errorMessage: $localize`:@@validation.message.lowercase:phải có ít nhất một kí tự thường.`,
  },
  {
    pattern: /(?=.*[0-9])/,
    errorMessage: $localize`:@@validation.message.number:phải có ít nhất một chữ số.`,
  },
  {
    pattern: /(?=.*[$@$!%*?&])/,
    errorMessage: $localize`:@@validation.message.specialCharacter:phải có ít nhất một kí tự đặc biệt ($@!%*?&).`,
  },
  {
    error: 'invalidCompared',
    errorMessage: $localize`:@@validation.message.invalidCompared:không khớp với mật khẩu!`,
  },
  {
    error: 'digitsOnly',
    errorMessage: $localize`:@@validation.message.digitsOnly:chỉ được gồm chữ số (0-9).`,
  },
  {
    error: 'max',
    errorMessage: $localize`:@@validation.message.max:vượt quá giá trị cho phép!`,
  },
  {
    error: 'invalidLocation',
    errorMessage: $localize`:@@validation.message.invalid:không hợp lệ!`,
  },
  {
    error: 'invalidExpiryTime',
    errorMessage: $localize`:@@validation.message.invalid:không hợp lệ!`,
  },
];
