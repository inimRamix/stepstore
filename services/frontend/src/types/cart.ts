export interface CartItem {
  id: string;
  product_id: string;
  product_name: string;
  size: string;
  quantity: number;
  price: string;
  subtotal: string;
}

export interface Cart {
  items: CartItem[];
  total: string;
}
