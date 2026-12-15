import { api } from "./client";
import type { Brand, Category, Product, ProductListResponse } from "@/types/catalog";

export interface ProductListParams {
  q?: string;
  brand_id?: string;
  category_id?: string;
  size?: string;
  min_price?: number;
  max_price?: number;
  in_stock?: boolean;
  include_inactive?: boolean;
  page?: number;
  page_size?: number;
}

export const catalogApi = {
  listCategories: async () =>
    (await api.get<Category[]>("/v1/categories")).data,

  listBrands: async () => (await api.get<Brand[]>("/v1/brands")).data,

  listProducts: async (params: ProductListParams = {}) =>
    (await api.get<ProductListResponse>("/v1/products", { params })).data,

  getProduct: async (id: string) =>
    (await api.get<Product>(`/v1/products/${id}`)).data,

  createCategory: async (name: string) =>
    (await api.post<Category>("/v1/categories", { name })).data,

  createBrand: async (name: string) =>
    (await api.post<Brand>("/v1/brands", { name })).data,
};
