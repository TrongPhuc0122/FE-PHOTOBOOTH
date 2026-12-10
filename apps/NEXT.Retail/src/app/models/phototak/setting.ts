export type Setting = {
  camera: Camera;
  printer: Printer;
  system: System;
  boothIds: string[];
};

export type Camera = {
  ae: string;
  iso: string;
  tv: string;
  av: string;
  exposure: string;
  wb: string;
  metering: string;
  quality: string;
  flash: string;
  afMode: string;
  pictureStyle: string;
  driveMode: string;
};

export type Printer = {
  colorCorrection: boolean;
  autoRotate: boolean;
  borderless: boolean;
  halfCut: boolean;
  printerDriverName: string;
};

/** SettingDto (GET /api/Setting). Ngày dạng "dd/MM/yyyy HH:mm:ss". */
export type SettingRecord = {
  settingId: number;
  camera: Camera;
  printer: Printer;
  system: System;
  updateAt: string;
  settingTime: string;
};

export type System = {
  default: Default;
  timer: Timer;
  capture: Capture;
  audio: Audio;
};

export type Default = {
  language: string;
  country: string;
  runMode: string;
  server: string;
  serverAddress: string;
};

export type Timer = {
  previewSeconds: number;
  selectScreenSeconds: number;
  selectPhotoSeconds: number;
  paymentWaitSeconds: number;
  errorScreenSeconds: number;
  selectFilterSeconds: number;
  paymentMethodSeconds: number;
  unitPricePaymentSeconds: number;
  selectVoucherSeconds: number;
  printWaitSeconds: number;
};

export type Capture = {
  totalShots: number;
  autoCaptureCountdown: number;
  shotsFor4Cut: number;
  shotsFor8Cut: number;
  maxThumbnails: number;
  evfGcIntervalSeconds: number;
  evfOffMs: number;
};

export type Audio = {
  voiceGuide: boolean;
  backgroundMusic: boolean;
  volume: number;
  printBackgroundMusic: boolean;
};