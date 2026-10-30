import {
  DateTimeIntl,
  DMatComponentIntl,
  IAlertIntl,
  IFileUploaderIntl,
  IModalIntl,
  ISelectIntl,
  ITableIntl,
  IValidationMessagesIntl,
  NumericPipe,
} from '@next/d-mat-component';
import { Injectable } from '@angular/core';

@Injectable()
export class DMatComponentInternationalization extends DMatComponentIntl {
  override alert: Partial<IAlertIntl> = {
    closeBtnLabel: $localize`:@@shared.label.close:Đóng`,
    confirmBtnLabel: $localize`:@@shared.label.confirm:Xác nhận`,
  };

  override datetime: Partial<DateTimeIntl> = {
    upSecondLabel: $localize`:@@datetimePicker.label.upSecond:Tăng một giây`,
    downSecondLabel: $localize`:@@datetimePicker.label.downSecond:Giảm một giây`,
    upMinuteLabel: $localize`:@@datetimePicker.label.upMinute:Tăng một phút`,
    downMinuteLabel: $localize`:@@datetimePicker.label.downMinute:Giảm một phút`,
    upHourLabel: $localize`:@@datetimePicker.label.upHour:Tăng một giờ`,
    downHourLabel: $localize`:@@datetimePicker.label.downHour:Giảm 1 giờ`,
    prevMonthLabel: $localize`:@@datetimePicker.label.prevMonth:Tháng trước`,
    nextMonthLabel: $localize`:@@datetimePicker.label.nextMonth:Tháng sau`,
    prevYearLabel: $localize`:@@datetimePicker.label.prevYear:Năm trước`,
    nextYearLabel: $localize`:@@datetimePicker.label.nextYear:Năm sau`,
    prevMultiYearLabel: $localize`:@@datetimePicker.label.prevMultiYear:21 năm trước`,
    nextMultiYearLabel: $localize`:@@datetimePicker.label.nextMultiYear:21 năm tới`,
    switchToMonthViewLabel: $localize`:@@datetimePicker.label.switchToMonthView:Chọn tháng`,
    switchToMultiYearViewLabel: $localize`:@@datetimePicker.label.switchToMultiYear:Chọn năm`,
    cancelBtnLabel: $localize`:@@datetimePicker.button.cancel:Hủy`,
    setBtnLabel: $localize`:@@datetimePicker.button.set:Đặt`,
    rangeFromLabel: $localize`:@@datetimePicker.label.rangeFrom:Từ`,
    rangeToLabel: $localize`:@@datetimePicker.label.rangeTo:Đến`,
    hour12AMLabel: $localize`:@@datetimePicker.label.hour12AM:SA`,
    hour12PMLabel: $localize`:@@datetimePicker.label.hour12PM:CH`,
  };

  override fileUploader: Partial<IFileUploaderIntl> = {
    dropPasteHint: $localize`:@@fileUploader.message.dropPaste:Kéo thả, dán để tải tệp`,
    orSeparatorHint: $localize`:@@shared.text.or:hoặc`,
    uploadBtnLabel: $localize`:@@fileUploader.button.upload:Tải lên`,
    supportedFileTypesHint: $localize`:@@fileUploader.message.supportedFileTypes:Hỗ trợ tệp:`,
    popupUploadCompleteLabel: $localize`:@@fileUploader.message.complete:Hoàn tất`,
    popupUploadInProgressLabel: $localize`:@@fileUploader.message.inProgress:Đang tải file lên...`,
    fileUploadCompleteLabel: $localize`:@@fileUploader.message.fileUploadComplete:Hoàn thành`,
    fileUploadInProgressLabel: $localize`:@@fileUploader.message.fileUploadInProgress:Đang tải...`,
  };

  override modal: Partial<IModalIntl> = {
    closeBtnLabel: $localize`:@@shared.label.close:Đóng`,
  };

  override select: Partial<ISelectIntl> = {
    noEntriesFoundLabel: $localize`:@@shared.message.noEntriesFound:Không tìm thấy dữ liệu`,
  };

  override table: Partial<ITableIntl> = {
    searchInputPlaceholder: $localize`:@@shared.placeholder.search:Tìm kiếm`,
    noDataRowLabel: $localize`:@@shared.message.noEntriesFound:Không tìm thấy dữ liệu`,
  };

  override validationMessages: Partial<IValidationMessagesIntl> = {
    required: (error: any, label: string) =>
      $localize`:@@validation.message.required:${label} không được bỏ trống!`,

    requiredMatch: (error: any, label: string) =>
      $localize`:@@validation.message.requiredMatch:${label} không tồn tại!`,

    owlDateTimeParse: (error: any, label: string) =>
      $localize`:@@validation.message.owlDateTimeParse:${label} không hợp lệ!`,

    owlDateTimeRange: (error: any, label: string) =>
      $localize`:@@validation.message.owlDateTimeRange:${label} phải chọn 2 ngày!`,

    email: (error: any, label: string) =>
      $localize`:@@validation.message.email:${label} không hợp lệ!`,

    dateTimeMinRange: (error: any, label: string) =>
      $localize`:@@validation.message.dateTimeMinRange:${label} phải ít nhất (${error.requiredRange}) ngày`,

    dateTimeMaxRange: (error: any, label: string) =>
      $localize`:@@validation.message.dateTimeMaxRange:${label} chỉ nhiều nhất (${error.requiredRange}) ngày`,

    dateTimeRange: (error: any, label: string) =>
      $localize`:Validation message for date time range error|This error is granted when date time range picker form control value has first date after second date@@validationMessagesDateTimeRange:Khoảng thời gian không hợp lệ!`,

    maxlength: (error: any, label: string) =>
      $localize`:@@validation.message.maxlength:${label} phải ít hơn ${error.requiredLength} ký tự`,

    min: (error: any, label: string) =>
      $localize`:@@validation.message.min:${label} phải lớn hơn (${new NumericPipe().transform(
        error.requiredMin
      )})`,

    validatePhoneNumber: (error: any, label: string) =>
      $localize`:@@validation.message.validatePhoneNumber:${label} không hợp lệ!`,

    emptyArray: (error: any, label: string) =>
      $localize`:@@validation.message.emptyArray:Phải lựa chọn ít nhất 1`,
  };
}
