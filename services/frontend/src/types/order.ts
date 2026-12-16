export type OrderStatus =
  | "new"
  | "assembling"
  | "shipped"
  | "delivered"
  | "completed"
  | "cancelled";

export interface OrderItem {
  product_id: string | null;
  product_name: string;
  size: string;
  quantity: number;
  price_at_order: string;
}

export interface Order {
  id: string;
  user_id: string;
  status: OrderStatus;
  total: string;
  contact_name: string;
  contact_phone: string;
  comment: string | null;
  created_at: string;
  items: OrderItem[];
}

export interface OrderListResponse {
  items: Order[];
  total: number;
  page: number;
  page_size: number;
}
