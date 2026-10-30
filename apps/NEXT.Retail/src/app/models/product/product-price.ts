export type ProductPrice = {
  id: number;
  name: string;
  code: string;
  quantity: number;
  image?: string; //url of the image
  prices: Price[];
};

export type Price = {
  id: number;
  productCode: number;
  typeId: number;
  typeName: string;
  price: number;
  updateTime?: Date;
  updateBy?: string;
};

export type PriceType = {
  id: number;
  name: string;
  description: string;
  isSystem: boolean;
};
