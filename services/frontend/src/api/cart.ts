import { api } from "./client";
import type { Cart } from "@/types/cart";

export const cartApi = {
  get: async () => (await api.get<Cart>("/v1/cart")).data,

  addItem: async (product_id: string, size: string, quantity: number) =>
    (
      await api.post<Cart>("/v1/cart/items", {
        product_id,
        size,
        quantity,
      })
    ).data,

  updateItem: async (item_id: string, quantity: number) =>
    (
      await api.patch<Cart>(`/v1/cart/items/${item_id}`, { quantity })
    ).data,

  deleteItem: async (item_id: string) =>
    (await api.delete<Cart>(`/v1/cart/items/${item_id}`)).data,

  clear: async () => {
    await api.delete("/v1/cart");
  },
};
