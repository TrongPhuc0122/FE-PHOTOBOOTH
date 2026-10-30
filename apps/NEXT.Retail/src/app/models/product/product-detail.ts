import { Branch } from '../company/branch';

interface BaseObject {
  id: number;
  name: string;
}

export interface Product extends BaseObject {
  code?: string;
  barCode?: string;
  description?: string;
  reservedQuantity?: number;
  quantity: number;
  basicUnit: string;
  units: string; //name1,ratio1;name2,ratio2;...
  unitPrice: number;
  cost: number;
  status: ProductStatus;
  note?: string;
  weight?: number;
  weightUnit: string;
  createdTime?: Date;
  isCombo: boolean;
  isSynced?: boolean;
  isGlobal: boolean;

  positionId?: number;
  position?: Position;

  brandId: number;
  brand: Brand;

  categoryId?: number;
  category?: Category;

  suppliers?: string;

  branches: Branch[];

  images: Image[];
  components?: ComponentProduct[];
}

export enum ProductStatus {
  Active = 1,
  Inactive = 2,
}

export const ProductStatusTrans: Record<ProductStatus | string, string> = {
  [ProductStatus.Active]: $localize`:@@product.status.active:Hàng đang kinh doanh`,
  [ProductStatus.Inactive]: $localize`:@@product.status.inactive:Hàng ngừng kinh doanh`,
};

export interface Position extends BaseObject {}

export interface Brand extends BaseObject {}

export interface Category extends BaseObject {
  parent?: Category;
}

export interface ComponentProduct extends BaseObject {
  code: string;
  quantity: number;
  images: number[];
}

export interface Image {
  id: number;
  pin: boolean;
  url: string; //used to display image
}

export class ProductImage implements Image {
  id: number;
  pin: boolean;
  image: string; //URL.createObject... used to add image
  url: string; //used to display image

  constructor(image?: Image) {
    if (image) {
      this.id = image?.id;
      this.url = image?.url;
      this.pin = image?.pin;
    }
  }

  setImage(base64: string): ProductImage {
    this.image = base64;
    this.url = base64;

    return this;
  }
}
