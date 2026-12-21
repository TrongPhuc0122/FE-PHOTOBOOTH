/**
 * Danh mục quyền, khớp backend Photobooth (Shared/Constants/Permissions.cs).
 * Tên quyền cũng là tên policy của từng endpoint ở backend.
 */
export const Permissions = {
  UserRead: 'user.read',
  UserWrite: 'user.write',
  UserDelete: 'user.delete',

  BoothRead: 'booth.read',
  BoothWrite: 'booth.write',
  BoothDelete: 'booth.delete',
  /** Cấp lại secret HMAC của booth: chỉ Admin. */
  BoothSecret: 'booth.secret',
  /** Đánh dấu lỗi đã sửa, đặt sức chứa giấy/ribbon. */
  BoothMaintain: 'booth.maintain',

  BranchRead: 'branch.read',
  BranchWrite: 'branch.write',
  BranchDelete: 'branch.delete',

  InvoiceRead: 'invoice.read',
  PaymentRead: 'payment.read',

  VoucherRead: 'voucher.read',
  VoucherWrite: 'voucher.write',
  VoucherDelete: 'voucher.delete',

  FrameRead: 'frame.read',
  FrameWrite: 'frame.write',
  FrameDelete: 'frame.delete',

  TopicRead: 'topic.read',
  TopicWrite: 'topic.write',
  TopicDelete: 'topic.delete',

  SettingRead: 'setting.read',
  /** Tạo cấu hình + đẩy cấu hình xuống booth. */
  SettingWrite: 'setting.write',

  /** Doanh thu, thống kê (api/DashBoard). */
  DashboardRead: 'dashboard.read',
  PhotoRead: 'photo.read',
} as const;

export type Permission = (typeof Permissions)[keyof typeof Permissions];

export const ALL_PERMISSIONS: Permission[] = Object.values(Permissions);

/** Quyền của vai trò "Staff" (Permissions.StaffDefaults ở backend). */
export const STAFF_PERMISSIONS: Permission[] = [
  Permissions.BoothRead,
  Permissions.BoothMaintain,
  Permissions.BranchRead,
  Permissions.InvoiceRead,
  Permissions.PaymentRead,
  Permissions.VoucherRead,
  Permissions.FrameRead,
  Permissions.TopicRead,
  Permissions.SettingRead,
  Permissions.PhotoRead,
];

/**
 * Backend không đưa quyền vào token và chưa có endpoint trả quyền của người dùng,
 * nên FE suy ra từ tên vai trò (GET /api/Auth/Me) theo dữ liệu seed của backend.
 * Chỉ dùng để ẩn/hiện giao diện; backend vẫn là nơi kiểm tra quyền thật.
 */
export const ROLE_PERMISSIONS: Record<string, Permission[]> = {
  admin: ALL_PERMISSIONS,
  staff: STAFF_PERMISSIONS,
};

export function permissionsOfRoles(roles: readonly string[] | null | undefined): Permission[] {
  const set = new Set<Permission>();
  for (const role of roles ?? []) {
    for (const p of ROLE_PERMISSIONS[role.trim().toLowerCase()] ?? []) set.add(p);
  }
  return [...set];
}
