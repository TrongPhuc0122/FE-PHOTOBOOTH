export enum FileType {
  Image = 'image/*',
  Video = 'video/*',
  Audio = 'audio/*',
  Pdf = 'application/pdf',
  Word = '.doc,.docx,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  Excel = '.xls,.xlsx,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  Text = 'text/plain',
  Csv = '.csv,text/csv',
  Ppt = '.ppt,.pptx,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation',
  Zip = '.zip,application/zip,application/x-zip-compressed',
  Json = 'application/json',
  Xml = 'application/xml,text/xml',
}