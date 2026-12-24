/** RoleDto của backend Photobooth. */
export type Role = {
  id: string;
  name: string;
  description?: string | null;
};

/** AccountDto của backend Photobooth (GET /api/Accounts, GET /api/Auth/Me). */
export type Account = {
  id: string;
  userName: string;
  fullName: string;
  email: string | null;
  emailConfirmed: boolean;
  /** Backend chưa trả trường này; form hồ sơ coi như tắt nếu thiếu. */
  twoFactorEnabled?: boolean;
  roles?: Role[] | null;
};

export type AccountDetail = Account;

/** Body của POST /api/Accounts (CreateAccountDto). */
export type CreateAccount = {
  userName: string;
  fullName: string;
  email: string | null;
  password: string;
  roleIds: string[];
};

/**
 * Backend chưa có endpoint liệt kê vai trò; đây là vai trò được seed sẵn (SeedData.AdminRoleId, StaffRoleId).
 * Thêm vai trò mới ở backend thì bổ sung vào đây.
 */
export const KNOWN_ROLES: Role[] = [
  {
    id: '11111111-1111-1111-1111-111111111111',
    name: 'Admin',
    description: $localize`:@@photobooth.fullSystemAccess:Toàn quyền hệ thống`,
  },
  {
    // SeedData.StaffRoleId
    id: '22222222-2222-2222-2222-222222222222',
    name: 'Staff',
    description: $localize`:@@photobooth.boothOperatorViewDataResolveBooth:Nhân viên vận hành booth: xem dữ liệu, xử lý lỗi booth`,
  },
];
