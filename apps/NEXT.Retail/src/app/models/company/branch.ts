import { CompanyAddress } from './company-address';

export type Branch = {
  id: number;
  name: string;
  address?: CompanyAddress;
};
