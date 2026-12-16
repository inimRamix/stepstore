import { useQuery } from "@tanstack/react-query";
import { Card, Empty, Spin, Table, Tag, Typography } from "antd";
import { useNavigate } from "react-router-dom";

import { ordersApi } from "@/api/orders";
import { formatPrice } from "@/utils/format";
import type { Order } from "@/types/order";

const { Title } = Typography;

const STATUS_LABELS: Record<string, { text: string; color: string }> = {
  new: { text: "Оформлен", color: "blue" },
  assembling: { text: "В сборке", color: "orange" },
  shipped: { text: "В пути", color: "geekblue" },
  delivered: { text: "Ожидает получения", color: "purple" },
  completed: { text: "Получен", color: "green" },
  cancelled: { text: "Отменён", color: "red" },
};

export default function OrdersPage() {
  const navigate = useNavigate();

  const { data, isLoading } = useQuery({
    queryKey: ["orders", 1],
    queryFn: () => ordersApi.list(1, 20),
  });

  if (isLoading) {
    return (
      <div style={{ textAlign: "center", padding: "80px 0" }}>
        <Spin size="large" />
      </div>
    );
  }

  const orders = data?.items ?? [];

  return (
    <div style={{ maxWidth: 1100, margin: "0 auto" }}>
      <Title level={2} style={{ marginBottom: 24 }}>
        Мои заказы
      </Title>

      {orders.length === 0 ? (
        <Card style={{ textAlign: "center", padding: "40px 0" }}>
          <Empty description="Заказов пока нет" />
        </Card>
      ) : (
        <Card style={{ borderRadius: 12 }}>
          <Table<Order>
            rowKey="id"
            dataSource={orders}
            pagination={false}
            onRow={(record) => ({
              onClick: () => navigate(`/orders/${record.id}`),
              style: { cursor: "pointer" },
            })}
            columns={[
              {
                title: "Дата",
                dataIndex: "created_at",
                render: (date: string) => new Date(date).toLocaleDateString("ru-RU"),
              },
              {
                title: "Позиций",
                dataIndex: "items",
                render: (items: Order["items"]) => items.length,
              },
              {
                title: "Сумма",
                dataIndex: "total",
                render: (total: string) => <strong>{formatPrice(total)}</strong>,
              },
              {
                title: "Статус",
                dataIndex: "status",
                render: (status: string) => {
                  const info = STATUS_LABELS[status] ?? { text: status, color: "default" };
                  return <Tag color={info.color}>{info.text}</Tag>;
                },
              },
            ]}
          />
        </Card>
      )}
    </div>
  );
}
