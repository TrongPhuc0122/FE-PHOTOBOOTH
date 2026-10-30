import { Branch } from '../company/branch';

export type Account = {
  id: string;
  userName: string;
  fullName: string;
  twoFactorEnabled: boolean;
  emailConfirmed: boolean;
  groups: GroupRole[];
  branches: Branch[];
};

export interface AccountDetail extends Omit<Account, 'groups' | 'branches'> {
  email: string | null;
  groups: Role[];
  groupIds: string[];
}

export type GroupRole = {
  id: string;
  name: string;
  description: string;
  users?: Account[];
  roles: Role[];
};

export type Role = {
  id: string;
  name: string;
  description: string;
  module: string;
};
