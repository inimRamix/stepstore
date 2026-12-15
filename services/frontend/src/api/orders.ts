import { api } from "./client";
import type { Order, OrderListResponse, OrderStatus } from "@/types/order";

export interface OrderItemInput {
  cart_item_id: string;
  quantity: number;
}

export interface OrderCreate {
  items: OrderItemInput[];
  contact_name: string;
  contact_phone: string;
}

export const ordersApi = {
  create: async (data: OrderCreate) =>
    (await api.post<Order>("/v1/orders", data)).data,

  list: async (page = 1, page_size = 20) =>
    (
      await api.get<OrderListResponse>("/v1/orders", {
        params: { page, page_size },
      })
    ).data,

  get: async (id: string) => (await api.get<Order>(`/v1/orders/${id}`)).data,

  updateStatus: async (id: string, status: OrderStatus) =>
    (await api.patch<Order>(`/v1/orders/${id}/status`, { status })).data,
};
