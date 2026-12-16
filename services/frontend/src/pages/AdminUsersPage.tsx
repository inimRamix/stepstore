import { useQuery, useQueryClient } from "@tanstack/react-query";
import { App, Button, Card, Spin, Table, Tag, Typography } from "antd";

import { usersApi, type UserRead } from "@/api/users";
import { useAuthStore } from "@/store/auth";

const { Title, Text } = Typography;

export default function AdminUsersPage() {
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const currentUser = useAuthStore((s) => s.user);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-users"],
    queryFn: () => usersApi.list(1, 100),
  });

  const users = data?.items ?? [];

  const handleToggleBlock = async (user: UserRead) => {
    try {
      await usersApi.toggleBlock(user.id);
      message.success(
        user.is_active ? "Пользователь заблокирован" : "Пользователь разблокирован",
      );
      await queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    } catch (err: unknown) {
      const detail =
        // @ts-expect-error axios error shape
        err?.response?.data?.detail ?? "Не удалось изменить статус";
      message.error(detail);
    }
  };

  if (isLoading) {
    return (
      <div style={{ textAlign: "center", padding: "80px 0" }}>
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 1200, margin: "0 auto" }}>
      <div style={{ marginBottom: 24 }}>
        <Title level={2} style={{ margin: 0 }}>
          Пользователи
        </Title>
        <Text type="secondary">Учётные записи сотрудников и покупателей.</Text>
      </div>

      <Card style={{ borderRadius: 12 }}>
        <Table<UserRead>
          rowKey="id"
          dataSource={users}
          pagination={{ pageSize: 20 }}
          columns={[
            {
              title: "Email",
              dataIndex: "email",
            },
            {
              title: "Роль",
              dataIndex: "role",
              width: 140,
              render: (role: string) =>
                role === "admin" ? (
                  <Tag color="green">Администратор</Tag>
                ) : (
                  <Tag>Покупатель</Tag>
                ),
            },
            {
              title: "Статус",
              dataIndex: "is_active",
              width: 140,
              render: (active: boolean) =>
                active ? (
                  <Tag color="green">Активен</Tag>
                ) : (
                  <Tag color="red">Заблокирован</Tag>
                ),
            },
            {
              title: "Дата регистрации",
              dataIndex: "created_at",
              width: 180,
              render: (date: string) => new Date(date).toLocaleDateString("ru-RU"),
            },
            {
              title: "",
              width: 160,
              render: (_, user) => {
                if (user.role === "admin") return null;
                if (currentUser?.id === user.id) return null;
                return (
                  <Button
                    danger={user.is_active}
                    onClick={() => handleToggleBlock(user)}
                  >
                    {user.is_active ? "Заблокировать" : "Разблокировать"}
                  </Button>
                );
              },
            },
          ]}
        />
      </Card>
    </div>
  );
}
