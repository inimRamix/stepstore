export interface Category {
  id: string;
  name: string;
  slug: string;
}

export interface Brand {
  id: string;
  name: string;
  slug: string;
}

export interface ProductSize {
  size: string;
  stock: number;
}

export interface Product {
  id: string;
  name: string;
  description: string | null;
  brand_id: string;
  category_id: string;
  price: string;
  image_key: string | null;
  thumbnail_key: string | null;
  is_active: boolean;
  sizes: ProductSize[];
}

export interface ProductListResponse {
  items: Product[];
  total: number;
  page: number;
  page_size: number;
}
