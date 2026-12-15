import { Button, Layout, Space, Typography } from "antd";
import { ShoppingCartOutlined, UserOutlined } from "@ant-design/icons";
import { Outlet, useNavigate } from "react-router-dom";

import { useAuthStore } from "@/store/auth";

const { Header, Content } = Layout;
const { Text } = Typography;

export default function PublicLayout() {
  const navigate = useNavigate();
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  const isAdmin = user?.role === "admin";

  return (
    <Layout style={{ minHeight: "100vh" }}>
      <Header
        style={{
          background: "#fff",
          padding: "0 32px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderBottom: "1px solid #f0f0f0",
          height: 64,
          lineHeight: 1.2,
          position: "sticky",
          top: 0,
          zIndex: 10,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            cursor: "pointer",
          }}
          onClick={() => navigate("/")}
        >
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: 10,
              background: "#1f4d3a",
              color: "#fff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: 800,
              fontSize: 14,
              letterSpacing: 1,
              flexShrink: 0,
            }}
          >
            SS
          </div>
          <div style={{ lineHeight: 1.2 }}>
            <div style={{ fontWeight: 700, fontSize: 14 }}>StepStore</div>
            <div style={{ fontSize: 11, color: "#8c8c8c" }}>
              обувной магазин
            </div>
          </div>
        </div>

        <Space size="middle" style={{ lineHeight: 1.2 }}>
          {!token ? (
            <>
              <Button type="text" onClick={() => navigate("/login")}>
                Войти
              </Button>
              <Button
                type="primary"
                style={{ background: "#1f4d3a", borderColor: "#1f4d3a" }}
                onClick={() => navigate("/register")}
              >
                Регистрация
              </Button>
            </>
          ) : (
            <>
              {isAdmin ? (
                <Button
                  type="primary"
                  onClick={() => navigate("/admin/products")}
                >
                  Админ-панель
                </Button>
              ) : (
                <>
                  <Button
                    icon={<ShoppingCartOutlined />}
                    onClick={() => navigate("/cart")}
                  >
                    Корзина
                  </Button>
                  <Button
                    icon={<UserOutlined />}
                    onClick={() => navigate("/orders")}
                  >
                    Мои заказы
                  </Button>
                </>
              )}
              <Text type="secondary" style={{ fontSize: 13 }}>
                {user?.email}
              </Text>
              <Button
                type="text"
                onClick={() => {
                  logout();
                  navigate("/login");
                }}
              >
                Выйти
              </Button>
            </>
          )}
        </Space>
      </Header>

      <Content style={{ background: "#fafafa" }}>
        <Outlet />
      </Content>
    </Layout>
  );
}
