import { createBrowserRouter, Navigate } from "react-router-dom";

import AdminRoute from "@/components/AdminRoute";
import AppLayout from "@/components/AppLayout";
import ProtectedRoute from "@/components/ProtectedRoute";
import RootLayout from "@/components/RootLayout";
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
import ProfilePage from "@/pages/ProfilePage";
import RegisterPage from "@/pages/RegisterPage";

export const router = createBrowserRouter([
  { path: "/login", element: <LoginPage /> },
  { path: "/register", element: <RegisterPage /> },
  { path: "/admin/activate", element: <ActivateAdminPage /> },

  // Публичные страницы: для гостя — PublicLayout, для авторизованного — AppLayout
  {
    element: <RootLayout />,
    children: [
      { path: "/", element: <CatalogPage /> },
      { path: "/products/:id", element: <ProductPage /> },
    ],
  },

  // Защищённые: ProtectedRoute снаружи, AppLayout внутри
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { path: "/cart", element: <CartPage /> },
          { path: "/orders", element: <OrdersPage /> },
          { path: "/orders/:id", element: <OrderDetailPage /> },
          { path: "/profile", element: <ProfilePage /> },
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
