import { Camera, Printer, System } from './setting';

export type SettingHistory = {
  settingId: number;
  camera: Camera;
  printer: Printer;
  system: System;
  updatedAt: string;
};