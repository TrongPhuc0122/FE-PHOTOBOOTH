import { NavItem } from '@next.client/shared';
import { Permissions } from './permissions';

export const navItems: NavItem[] = [
  // ====== DASHBOARH ======

  // ====== PRODUCT ======

  // ====== PARTNER ======
  
  // ====== TRANSACTION ======   
  
  // ====== THIẾT LẬP KÊNH ======
  
  // ====== REPORT ======
  
  // ====== ACCOUNT ======
  {
    label: $localize`:@@shared.label.management:Quản lý`,
    icon: 'admin_panel_settings',
    authOptions: { permissions: [Permissions.UserRead] },
    children: [
      {
        label: $localize`:@@shared.label.account:Tài khoản`,
        icon: 'account_circle',
        routerLink: '/account/list',
        authOptions: { permissions: [Permissions.UserRead] },
      },
    ],
  },
    // ===== PHOTOBOOTH =====
  {
    label: $localize`:@@nav.label.branch:Chi nhánh`,
    icon: 'store',
    routerLink: '/branch',
    authOptions: { permissions: [Permissions.BranchRead] },
  },
  {
    label: $localize`:@@nav.label.booth:Booth`,
    icon: 'photo_camera_front',
    routerLink: '/booth',
    authOptions: { permissions: [Permissions.BoothRead] },
  },
  {
    label: $localize`:@@nav.label.voucher:Voucher`,
    icon: 'confirmation_number',
    routerLink: '/voucher',
    authOptions: { permissions: [Permissions.VoucherRead] },
  },
  {
    label: $localize`:@@nav.label.invoice:Hóa đơn`,
    icon: 'receipt_long',
    routerLink: '/invoice',
    authOptions: { permissions: [Permissions.InvoiceRead] },
  },
  {
    label: $localize`:@@nav.label.phototakDashboard:Trang chủ`,
    icon: 'home',
    routerLink: '/dashboard',
    authOptions: { permissions: [Permissions.DashboardRead] },
  },
  {
    label: $localize`:@@shared.label.setting:Cài đặt`,
    icon: 'settings',
    authOptions: { permissions: [Permissions.TopicRead, Permissions.FrameRead, Permissions.SettingRead], isRequiredAll: false },
    children: [
      {
        label: $localize`:@@nav.label.topic:Chủ đề`,
        icon: 'topic',
        routerLink: '/setting/topic',
        authOptions: { permissions: [Permissions.TopicRead] },
      },
      {
        label: $localize`:@@nav.label.frame:Khung ảnh`,
        icon: 'image',
        routerLink: '/setting/frame',
        authOptions: { permissions: [Permissions.FrameRead] },
      },
      {
        label: $localize`:@@nav.label.setting:Cấu hình booth`,
        icon: 'tune',
        routerLink: '/setting/setting',
        authOptions: { permissions: [Permissions.SettingRead] },
      },
      {
        label: $localize`:@@nav.label.settingHistory:Lịch sử cấu hình`,
        icon: 'history',
        routerLink: '/setting/history',
        authOptions: { permissions: [Permissions.SettingRead] },
      },
    ],
  },
  {
    label: $localize`:@@nav.label.payment:Thanh toán`,
    icon: 'payments',
    routerLink: '/payment',
    authOptions: { permissions: [Permissions.PaymentRead] },
  },
];
