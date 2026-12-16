import { useQuery, useQueryClient } from "@tanstack/react-query";
import { App, Card, Select, Spin, Table, Tag, Typography } from "antd";
import { useNavigate } from "react-router-dom";

import { ordersApi } from "@/api/orders";
import { formatPrice } from "@/utils/format";
import type { Order, OrderStatus } from "@/types/order";

const { Title, Text } = Typography;

const STATUS_OPTIONS: { value: OrderStatus; label: string; color: string }[] = [
  { value: "new", label: "Оформлен", color: "blue" },
  { value: "assembling", label: "В сборке", color: "orange" },
  { value: "shipped", label: "В пути", color: "geekblue" },
  { value: "delivered", label: "Ожидает получения", color: "purple" },
  { value: "completed", label: "Получен", color: "green" },
  { value: "cancelled", label: "Отменён", color: "red" },
];

const STATUS_MAP = Object.fromEntries(STATUS_OPTIONS.map((s) => [s.value, s]));

export default function AdminOrdersPage() {
  const { message } = App.useApp();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["admin-orders"],
    queryFn: () => ordersApi.list(1, 100),
  });

  const orders = data?.items ?? [];

  const handleStatusChange = async (orderId: string, status: OrderStatus) => {
    try {
      await ordersApi.updateStatus(orderId, status);
      message.success("Статус изменён");
      await queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
      await queryClient.invalidateQueries({ queryKey: ["orders"] });
    } catch {
      message.error("Не удалось изменить статус");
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
    <div style={{ maxWidth: 1400, margin: "0 auto" }}>
      <div style={{ marginBottom: 24 }}>
        <Title level={2} style={{ margin: 0 }}>
          Заказы
        </Title>
        <Text type="secondary">Все заказы покупателей.</Text>
      </div>

      <Card style={{ borderRadius: 12 }}>
        <Table<Order>
          rowKey="id"
          dataSource={orders}
          pagination={{ pageSize: 20 }}
          onRow={(record) => ({
            onClick: () => navigate(`/orders/${record.id}`),
            style: { cursor: "pointer" },
          })}
          columns={[
            {
              title: "Дата",
              dataIndex: "created_at",
              width: 180,
              render: (date: string) => new Date(date).toLocaleDateString("ru-RU"),
            },
            {
              title: "Получатель",
              dataIndex: "contact_name",
              render: (name: string, order) => (
                <div>
                  <div style={{ fontWeight: 600 }}>{name}</div>
                  <div style={{ fontSize: 12, color: "#8c8c8c" }}>
                    {order.contact_phone}
                  </div>
                </div>
              ),
            },
            {
              title: "Позиций",
              dataIndex: "items",
              width: 100,
              render: (items: Order["items"]) => items.length,
            },
            {
              title: "Сумма",
              dataIndex: "total",
              width: 140,
              render: (total: string) => (
                <strong>{formatPrice(total)}</strong>
              ),
            },
            {
              title: "Статус",
              dataIndex: "status",
              width: 220,
              render: (status: OrderStatus, order) => (
                <Select
                  value={status}
                  style={{ width: 200 }}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(value) => handleStatusChange(order.id, value)}
                  options={STATUS_OPTIONS.map((s) => ({
                    value: s.value,
                    label: <Tag color={s.color}>{s.label}</Tag>,
                  }))}
                />
              ),
            },
          ]}
        />
      </Card>
    </div>
  );
}
