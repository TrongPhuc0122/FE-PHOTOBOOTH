export const navItems = [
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
    authOptions: {
      permissions: ['SettingAccount'],
    },
    children: [
      {
        label: $localize`:@@shared.label.account:Tài khoản`,
        icon: 'account_circle',
        routerLink: '/account/list',
      },
      {
        label: $localize`:@@nav.label.rolesPermissions:Phân quyền`,
        icon: 'security',
        routerLink: '/account/roles-permissions',
      },
    ],
  },
    // ===== PHOTOBOOTH =====
  {
    label: $localize`:@@nav.label.branch:Chi nhánh`,
    icon: 'store',
    routerLink: '/branch',
  },
  {
    label: $localize`:@@nav.label.booth:Booth`,
    icon: 'photo_camera_front',
    routerLink: '/booth',
  },
  {
    label: $localize`:@@nav.label.voucher:Voucher`,
    icon: 'confirmation_number',
    routerLink: '/voucher',
  },
  {
    label: $localize`:@@nav.label.invoice:Invoice`,
    icon: 'receipt_long',
    routerLink: '/invoice',
  },
  {
    label: $localize`:@@nav.label.phototakDashboard:Trang chủ`,
    icon: 'home',
    routerLink: '/dashboard',
  },
  {
    label: $localize`:@@shared.label.setting:Setting`,
    icon: 'setting',
    children: [
      {
        label: $localize`:@@nav.label.topic:Topic`,
        icon: 'topic',
        routerLink: '/setting/topic',
      },
      {
        label: $localize`:@@nav.label.frame:Frame`,
        icon: 'image',
        routerLink: '/setting/frame',
      },
      {
        label: $localize`:@@nav.label.setting:Setting`,
        icon: 'setting',
        routerLink: '/setting/setting',
      },
    ],
  },
];
