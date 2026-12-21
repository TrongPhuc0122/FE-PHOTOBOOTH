/** Người dùng đang đăng nhập, dựng từ token mà backend Photobooth trả về. */
export type AuthUser = {
  /** Claim nameidentifier trong access token. */
  id: string;
  username: string;
  /** Claim "fullname" trong access token. */
  fullName: string;
  accessToken: string;
  refreshToken: string;
  /** Tên vai trò lấy từ GET /api/Auth/Me, dùng để suy ra quyền phía FE. */
  roles?: string[];
  /** Lấy từ AuthenticationResult (login/refresh); /api/Auth/Me chưa trả trường này. */
  twoFactorEnabled?: boolean;
};

/** Body trả về của POST /api/Auth/Login, Login2FA và Refresh (AuthenticationResult). */
export type AuthenticationResult = {
  accessToken: string;
  refreshToken: string;
  twoFactorEnabled: boolean;
  userName: string;
};
