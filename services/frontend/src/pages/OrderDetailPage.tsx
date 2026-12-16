import { useQuery } from "@tanstack/react-query";
import { Button, Card, Spin, Table, Tag, Typography } from "antd";
import { ArrowLeftOutlined } from "@ant-design/icons";
import { useNavigate, useParams } from "react-router-dom";

import { ordersApi } from "@/api/orders";
import { formatPrice } from "@/utils/format";
import type { OrderItem } from "@/types/order";

const { Title, Text } = Typography;

const STATUS_LABELS: Record<string, { text: string; color: string }> = {
  new: { text: "Оформлен", color: "blue" },
  assembling: { text: "В сборке", color: "orange" },
  shipped: { text: "В пути", color: "geekblue" },
  delivered: { text: "Ожидает получения", color: "purple" },
  completed: { text: "Получен", color: "green" },
  cancelled: { text: "Отменён", color: "red" },
};

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: order, isLoading } = useQuery({
    queryKey: ["order", id],
    queryFn: () => ordersApi.get(id!),
    enabled: Boolean(id),
  });

  if (isLoading) {
    return (
      <div style={{ textAlign: "center", padding: "80px 0" }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!order) {
    return (
      <div style={{ maxWidth: 1000, margin: "0 auto" }}>
        <Title level={3}>Заказ не найден</Title>
        <Button onClick={() => navigate("/orders")}>К списку заказов</Button>
      </div>
    );
  }

  const statusInfo = STATUS_LABELS[order.status] ?? {
    text: order.status,
    color: "default",
  };

  return (
    <div style={{ maxWidth: 1000, margin: "0 auto" }}>
      <Button
        type="text"
        icon={<ArrowLeftOutlined />}
        onClick={() => navigate("/orders")}
        style={{ marginBottom: 16 }}
      >
        К заказам
      </Button>

      <Card style={{ borderRadius: 12, marginBottom: 16 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            flexWrap: "wrap",
            gap: 16,
          }}
        >
          <div>
            <Title level={3} style={{ margin: 0 }}>
              Заказ от {new Date(order.created_at).toLocaleDateString("ru-RU")}
            </Title>
          </div>
          <Tag color={statusInfo.color} style={{ fontSize: 14, padding: "4px 12px" }}>
            {statusInfo.text}
          </Tag>
        </div>

        <div style={{ marginTop: 20, display: "flex", gap: 32, flexWrap: "wrap" }}>
          <div>
            <Text type="secondary" style={{ display: "block", fontSize: 12 }}>
              Получатель
            </Text>
            <Text strong>{order.contact_name}</Text>
          </div>
          <div>
            <Text type="secondary" style={{ display: "block", fontSize: 12 }}>
              Телефон
            </Text>
            <Text strong>{order.contact_phone}</Text>
          </div>
          <div>
            <Text type="secondary" style={{ display: "block", fontSize: 12 }}>
              Сумма заказа
            </Text>
            <Text strong style={{ fontSize: 18, color: "#1f4d3a" }}>
              {formatPrice(order.total)}
            </Text>
          </div>
        </div>
      </Card>

      <Card style={{ borderRadius: 12 }} title="Состав заказа">
        <Table<OrderItem>
          rowKey={(item) => `${item.product_id}-${item.size}`}
          dataSource={order.items}
          pagination={false}
          columns={[
            {
              title: "Товар",
              dataIndex: "product_name",
              render: (name: string, item) => (
                <div>
                  <div style={{ fontWeight: 600 }}>
                    {name}
                    {item.product_id === null && (
                      <Tag color="default" style={{ marginLeft: 8 }}>
                        Товар удалён
                      </Tag>
                    )}
                  </div>
                  <div style={{ fontSize: 12, color: "#8c8c8c" }}>
                    Размер: {item.size}
                  </div>
                </div>
              ),
            },
            {
              title: "Цена",
              dataIndex: "price_at_order",
              width: 140,
              render: (price: string) => formatPrice(price),
            },
            {
              title: "Количество",
              dataIndex: "quantity",
              width: 120,
            },
            {
              title: "Сумма",
              width: 140,
              render: (_: unknown, item) => (
                <Text strong>
                  {formatPrice(
                    Number(item.price_at_order) * item.quantity,
                  )}
                </Text>
              ),
            },
          ]}
        />
      </Card>
    </div>
  );
}
