import { httpDelete, httpGet, httpPost } from "@/shared/api/http";

export interface CustomerFavoritesApiResponse {
  count: number;
  results: unknown[];
}

export interface CustomerFavoriteChangeApiResponse {
  slug: string;
  added?: boolean;
  removed?: boolean;
}

export const customerFavoritesApi = {
  list(signal?: AbortSignal) {
    return httpGet<CustomerFavoritesApiResponse>(
      "/api/customer/favorites/profile/",
      { signal },
    );
  },
  remove(slug: string) {
    return httpDelete<CustomerFavoriteChangeApiResponse | undefined>(
      `/api/customer/favorites/profile/${encodeURIComponent(slug)}/`,
    );
  },
  add(slug: string) {
    return httpPost<CustomerFavoriteChangeApiResponse>(
      `/api/customer/favorites/profile/${encodeURIComponent(slug)}/`,
    );
  },
};
