import { OwlDateTimeIntl } from '@danielmoncada/angular-datetime-picker';
import { NumericPipe } from '../pipes';
import { Injectable } from '@angular/core';

export interface IAlertIntl {
  closeBtnLabel: string;
  confirmBtnLabel: string;
}

export class DateTimeIntl extends OwlDateTimeIntl {
  override upSecondLabel = 'Tăng một giây';
  override downSecondLabel = 'Giảm một giây';
  override upMinuteLabel = 'Tăng một phút';
  override downMinuteLabel = 'Giảm một phút';
  override upHourLabel = 'Tăng một giờ';
  override downHourLabel = 'Giảm 1 giờ';
  override prevMonthLabel = 'Tháng trước';
  override nextMonthLabel = 'Tháng sau';
  override prevYearLabel = 'Năm trước';
  override nextYearLabel = 'Năm sau';
  override prevMultiYearLabel = '21 năm trước';
  override nextMultiYearLabel = '21 năm tới';
  override switchToMonthViewLabel = 'Chọn tháng';
  override switchToMultiYearViewLabel = 'Chọn năm';
  override cancelBtnLabel = 'Hủy';
  override setBtnLabel = 'Đặt';
  override rangeFromLabel = 'Từ';
  override rangeToLabel = 'Đến';
  override hour12AMLabel = 'AM';
  override hour12PMLabel = 'PM';
}

export interface IFileUploaderIntl {
  dropPasteHint: string;
  orSeparatorHint: string;
  uploadBtnLabel: string;
  supportedFileTypesHint: string;
  popupUploadCompleteLabel: string;
  popupUploadInProgressLabel: string;
  fileUploadCompleteLabel: string;
  fileUploadInProgressLabel: string;
}

export interface IModalIntl {
  closeBtnLabel: string;
}

export interface ISelectIntl {
  noEntriesFoundLabel: string;
}

export interface ITableIntl {
  searchInputPlaceholder: string
  noDataRowLabel: string;
}

export interface IValidationMessagesIntl {
  required: (error: any, label: string) => string;
  requiredMatch: (error: any, label: string) => string;
  owlDateTimeParse: (error: any, label: string) => string;
  owlDateTimeRange: (error: any, label: string) => string;
  email: (error: any, label: string) => string;
  dateTimeMinRange: (error: any, label: string) => string;
  dateTimeMaxRange: (error: any, label: string) => string;
  dateTimeRange: (error: any, label: string) => string;
  maxlength: (error: any, label: string) => string;
  min: (error: any, label: string) => string;
  validatePhoneNumber: (error: any, label: string) => string;
  emptyArray: (error: any, label: string) => string;
}

type OnlyIntl<T> = {
  [K in keyof T]: T[K] extends Function ? never : K;
}[keyof T];

@Injectable({
  providedIn: 'root',
})
export class DMatComponentIntl {
  alert: Partial<IAlertIntl>;

  datetime: Partial<DateTimeIntl>;

  fileUploader: Partial<IFileUploaderIntl>;

  modal: Partial<IModalIntl>;

  select: Partial<ISelectIntl>;

  table: Partial<ITableIntl>;

  validationMessages: Partial<IValidationMessagesIntl>;

  constructor() {
    this.alert = {
      closeBtnLabel: 'Đóng',
      confirmBtnLabel: 'Xác nhận',
      ...this.alert,
    };

    this.datetime = new DateTimeIntl();

    this.fileUploader = {
      dropPasteHint: 'Kéo thả, dán để tải tệp',
      orSeparatorHint: 'hoặc',
      uploadBtnLabel: 'Tải lên',
      supportedFileTypesHint: 'Hỗ trợ tệp:',
      popupUploadCompleteLabel: 'Hoàn tất',
      popupUploadInProgressLabel: 'Đang tải file lên...',
      fileUploadCompleteLabel: 'Đang tải...',
      fileUploadInProgressLabel: 'Hoàn thành',
      ...this.fileUploader,
    };

    this.modal = {
      closeBtnLabel: 'Đóng',
      ...this.modal,
    };

    this.select = {
      noEntriesFoundLabel: 'Không tìm thấy dữ liệu',
      ...this.select,
    };

    this.table = {
      searchInputPlaceholder: 'Tìm kiếm',
      noDataRowLabel: 'Không tìm thấy dữ liệu',
      ...this.table,
    };

    this.validationMessages = {
      required: (error: any, label: string) => `${label} không được bỏ trống!`,

      requiredMatch: (error: any, label: string) => `${label} không tồn tại!`,

      owlDateTimeParse: (error: any, label: string) => `${label} không hợp lệ!`,

      owlDateTimeRange: (error: any, label: string) =>
        `${label} phải chọn 2 ngày!`,

      email: (error: any, label: string) => `${label} không hợp lệ!`,

      dateTimeMinRange: (error: any, label: string) =>
        `${label} phải ít nhất (${error.requiredRange}) ngày`,

      dateTimeMaxRange: (error: any, label: string) =>
        `${label} chỉ nhiều nhất (${error.requiredRange}) ngày`,

      dateTimeRange: (error: any, label: string) =>
        `Khoảng thời gian không hợp lệ!`,

      maxlength: (error: any, label: string) =>
        `${label} phải ít hơn ${error.requiredLength} ký tự`,

      min: (error: any, label: string) =>
        `${label} phải lớn hơn (${new NumericPipe().transform(
          error.requiredMin
        )})`,

      validatePhoneNumber: (error: any, label: string) =>
        `${label} không hợp lệ!`,

      emptyArray: (error: any, label: string) => `Phải lựa chọn ít nhất 1`,
      ...this.validationMessages,
    };
  }

  getIntl<K extends OnlyIntl<DMatComponentIntl>>(key: K) {
    if (key === 'datetime') return this.getDatetimeIntl() as this[K];

    return this[key];
  }

  private getDatetimeIntl(): DateTimeIntl {
    return Object.assign(new DateTimeIntl(), this.datetime);
  }
}
