import { Camera, Printer, System } from './setting';

export type BoothSetting = {
  settingId: number;
  camera: Camera;
  printer: Printer;
  system: System;
  updatedAt: string;
};