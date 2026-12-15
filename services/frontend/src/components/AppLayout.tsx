import { Avatar, Button, Layout, Menu, Space, Typography } from "antd";
import {
  AppstoreOutlined,
  LogoutOutlined,
  ShoppingCartOutlined,
  ShoppingOutlined,
  TagsOutlined,
  TeamOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { Outlet, useLocation, useNavigate } from "react-router-dom";

import { useAuthStore } from "@/store/auth";

const { Header, Sider, Content } = Layout;
const { Text } = Typography;

export default function AppLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  const isAdmin = user?.role === "admin";
  const selectedKey = location.pathname.split("/")[1] || "catalog";

  const customerMenu = [
    { key: "catalog", icon: <AppstoreOutlined />, label: "Каталог" },
    { key: "cart", icon: <ShoppingCartOutlined />, label: "Корзина" },
    { key: "orders", icon: <ShoppingOutlined />, label: "Мои заказы" },
  ];

  const adminMenu = [
    { key: "catalog", icon: <AppstoreOutlined />, label: "Каталог" },
    { key: "admin/products", icon: <TagsOutlined />, label: "Товары" },
    { key: "admin/orders", icon: <ShoppingOutlined />, label: "Заказы" },
    { key: "admin/users", icon: <TeamOutlined />, label: "Пользователи" },
  ];

  const menuItems = isAdmin ? adminMenu : customerMenu;
  const activeRoot = isAdmin && location.pathname.startsWith("/admin")
    ? location.pathname.split("/").slice(0, 2).join("/")
    : selectedKey;

  const currentLabel =
    menuItems.find(
      (m) =>
        m.key === activeRoot ||
        (m.key === selectedKey && !m.key.includes("/"))
    )?.label || "Каталог";

  return (
    <Layout style={{ height: "100vh", overflow: "hidden" }}>
      <Sider
        width={250}
        theme="light"
        style={{
          borderRight: "1px solid #f0f0f0",
          display: "flex",
          flexDirection: "column",
          height: "100vh",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            height: "100%",
            overflowY: "auto",
          }}
        >
          <div
            style={{
              padding: "24px 16px",
              display: "flex",
              alignItems: "center",
              gap: 12,
              cursor: "pointer",
              flexShrink: 0,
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
              }}
            >
              SS
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 14 }}>StepStore</div>
              <div style={{ fontSize: 11, color: "#8c8c8c" }}>
                обувной магазин
              </div>
            </div>
          </div>

          <div
            style={{
              padding: "0 24px 8px",
              fontSize: 11,
              fontWeight: 600,
              color: "#8c8c8c",
              letterSpacing: 1,
              flexShrink: 0,
            }}
          >
            {isAdmin ? "АДМИНИСТРИРОВАНИЕ" : "ПОКУПКИ"}
          </div>

          <Menu
            mode="inline"
            selectedKeys={[activeRoot]}
            style={{ borderRight: 0, flex: 1 }}
            onClick={({ key }) => navigate(`/${key}`)}
            items={menuItems}
          />

          <div
            style={{
              padding: "16px",
              borderTop: "1px solid #f0f0f0",
              flexShrink: 0,
            }}
          >
            <Menu
              mode="inline"
              selectable={false}
              style={{ borderRight: 0 }}
              items={[
                {
                  key: "logout",
                  icon: <LogoutOutlined />,
                  label: "Выйти",
                  onClick: () => {
                    logout();
                    navigate("/login");
                  },
                },
              ]}
            />
            <div
              style={{
                marginTop: 16,
                display: "flex",
                alignItems: "center",
                gap: 12,
                paddingLeft: 4,
              }}
            >
              <Avatar
                style={{ background: "#e8f0eb", color: "#1f4d3a" }}
                icon={<UserOutlined />}
              />
              <div style={{ minWidth: 0, flex: 1 }}>
                <div
                  style={{
                    fontWeight: 600,
                    fontSize: 13,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                  title={user?.email}
                >
                  {user?.email || "Пользователь"}
                </div>
                <div style={{ fontSize: 11, color: "#8c8c8c" }}>
                  {user?.role === "admin" ? "Администратор" : "Покупатель"}
                </div>
              </div>
            </div>
          </div>
        </div>
      </Sider>

      <Layout style={{ display: "flex", flexDirection: "column" }}>
        <Header
          style={{
            background: "#fff",
            padding: "0 24px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderBottom: "1px solid #f0f0f0",
            height: 64,
            lineHeight: 1.2,
            flexShrink: 0,
          }}
        >
          <div style={{ color: "#8c8c8c", fontSize: 13 }}>
            Рабочая область &gt;{" "}
            <Text strong style={{ color: "#1f1f1f" }}>
              {currentLabel}
            </Text>
          </div>
          <Space>
            {!isAdmin && (
              <Button
                type="primary"
                icon={<ShoppingCartOutlined />}
                style={{ background: "#1f4d3a", borderColor: "#1f4d3a" }}
                onClick={() => navigate("/cart")}
              >
                Корзина
              </Button>
            )}
          </Space>
        </Header>

        <Content
          style={{
            padding: 24,
            overflowY: "auto",
            overflowX: "hidden",
            flex: 1,
            boxSizing: "border-box",
            background: "#fafafa",
          }}
        >
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}
