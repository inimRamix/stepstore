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

  createProduct: async (data: ProductCreateInput) =>
    (await api.post<Product>("/v1/products", data)).data,

  updateProduct: async (id: string, data: ProductUpdateInput) =>
    (await api.patch<Product>(`/v1/products/${id}`, data)).data,

  deactivateProduct: async (id: string) => {
    await api.delete(`/v1/products/${id}`);
  },

  uploadProductImage: async (id: string, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return (
      await api.post<{ image_key: string; thumbnail_key: string }>(
        `/v1/products/${id}/image`,
        form,
        { headers: { "Content-Type": "multipart/form-data" } },
      )
    ).data;
  },
};

export interface ProductSizeInput {
  size: string;
  stock: number;
}

export interface ProductCreateInput {
  name: string;
  description?: string | null;
  brand_id: string;
  category_id: string;
  price: number;
  sizes: ProductSizeInput[];
}

export interface ProductUpdateInput {
  name?: string;
  description?: string | null;
  brand_id?: string;
  category_id?: string;
  price?: number;
  sizes?: ProductSizeInput[];
  is_active?: boolean;
}
