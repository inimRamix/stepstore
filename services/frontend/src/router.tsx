import { createBrowserRouter, Navigate } from "react-router-dom";

import AdminRoute from "@/components/AdminRoute";
import AppLayout from "@/components/AppLayout";
import ProtectedRoute from "@/components/ProtectedRoute";
import PublicLayout from "@/components/PublicLayout";
import ActivateAdminPage from "@/pages/ActivateAdminPage";
import AdminOrdersPage from "@/pages/AdminOrdersPage";
import AdminProductsPage from "@/pages/AdminProductsPage";
import AdminUsersPage from "@/pages/AdminUsersPage";
import CartPage from "@/pages/CartPage";
import CatalogPage from "@/pages/CatalogPage";
import LoginPage from "@/pages/LoginPage";
import OrderDetailPage from "@/pages/OrderDetailPage";
import OrdersPage from "@/pages/OrdersPage";
import ProductPage from "@/pages/ProductPage";
import RegisterPage from "@/pages/RegisterPage";

export const router = createBrowserRouter([
  { path: "/login", element: <LoginPage /> },
  { path: "/register", element: <RegisterPage /> },
  { path: "/admin/activate", element: <ActivateAdminPage /> },

  // Публичная витрина — доступна всем
  {
    element: <PublicLayout />,
    children: [
      { path: "/", element: <CatalogPage /> },
      { path: "/products/:id", element: <ProductPage /> },
    ],
  },

  // Личный кабинет и админка — только для авторизованных
  {
    element: <AppLayout />,
    children: [
      {
        element: <ProtectedRoute />,
        children: [
          { path: "/cart", element: <CartPage /> },
          { path: "/orders", element: <OrdersPage /> },
          { path: "/orders/:id", element: <OrderDetailPage /> },
          {
            element: <AdminRoute />,
            children: [
              { path: "/admin/products", element: <AdminProductsPage /> },
              { path: "/admin/orders", element: <AdminOrdersPage /> },
              { path: "/admin/users", element: <AdminUsersPage /> },
            ],
          },
        ],
      },
    ],
  },

  { path: "*", element: <Navigate to="/" replace /> },
]);
