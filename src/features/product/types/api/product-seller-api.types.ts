export type ProductSellerTypeApi = "verified" | "trusted" | "iranmobix";

export interface ProductSellerApi {
  seller_url?: string | null;
  id: number | null;
  name: string;
  badges: ProductSellerTypeApi[] | null;
}

export interface ProductSellerTypeFilterApi {
  value: ProductSellerTypeApi;
  label: string;
}
