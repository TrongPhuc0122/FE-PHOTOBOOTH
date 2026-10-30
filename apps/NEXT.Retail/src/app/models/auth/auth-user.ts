import { Branch } from '../company/branch';

export type AuthUser = {
  id: string;
  fullName: string;
  username: string;
  companyId?: string;
  branch: Branch;
  accessToken: TokenType;
  refreshToken: TokenType;
  firebaseIdToken?: string;
};

export type TokenType = {
  expiryTokenDate: Date;
  token: string;
};
