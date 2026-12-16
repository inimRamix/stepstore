import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  App,
  Button,
  Card,
  Checkbox,
  Divider,
  Empty,
  Form,
  Input,
  Modal,
  Space,
  Spin,
  Table,
  Typography,
} from "antd";
import { DeleteOutlined, ShoppingOutlined } from "@ant-design/icons";
import { useNavigate } from "react-router-dom";

import { cartApi } from "@/api/cart";
import { ordersApi } from "@/api/orders";
import { formatPrice, formatPhone } from "@/utils/format";
import type { CartItem } from "@/types/cart";

import { useAuthStore } from "@/store/auth";

const { Title, Text } = Typography;

interface CheckoutForm {
  contact_name: string;
  contact_phone: string;
}

export default function CartPage() {
  const { message } = App.useApp();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form] = Form.useForm<CheckoutForm>();

  const { data: cart, isLoading } = useQuery({
    queryKey: ["cart"],
    queryFn: cartApi.get,
  });

  const items = cart?.items ?? [];

  const toggleAll = (checked: boolean) => {
    if (checked) setSelectedIds(new Set(items.map((i) => i.id)));
    else setSelectedIds(new Set());
  };

  const handleQuantityChange = async (item: CartItem, quantity: number) => {
    if (quantity < 1) return;
    try {
      await cartApi.updateItem(item.id, quantity);
      await queryClient.invalidateQueries({ queryKey: ["cart"] });
    } catch (err: unknown) {
      const detail =
        // @ts-expect-error axios error shape
        err?.response?.data?.detail ?? "Не удалось изменить количество";
      message.error(detail);
    }
  };

  const handleDelete = async (item: CartItem) => {
    try {
      await cartApi.deleteItem(item.id);
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(item.id);
        return next;
      });
      await queryClient.invalidateQueries({ queryKey: ["cart"] });
    } catch {
      message.error("Не удалось удалить позицию");
    }
  };

  const selectedItems = items.filter((i) => selectedIds.has(i.id));
  const selectedTotal = selectedItems.reduce(
    (sum, item) => sum + Number(item.subtotal),
    0,
  );

  const openCheckout = () => {
    if (selectedItems.length === 0) {
      message.warning("Выберите товары для заказа");
      return;
    }
    setCheckoutOpen(true);
  };

  const handleCheckout = async (values: CheckoutForm) => {
    setSubmitting(true);
    try {
      const order = await ordersApi.create({
        items: selectedItems.map((item) => ({
          cart_item_id: item.id,
          quantity: item.quantity,
        })),
        contact_name: values.contact_name,
        contact_phone: values.contact_phone,
      });
      message.success("Заказ оформлен");
      setCheckoutOpen(false);
      setSelectedIds(new Set());
      form.resetFields();
      await queryClient.invalidateQueries({ queryKey: ["cart"] });
      await queryClient.invalidateQueries({ queryKey: ["orders"] });
      navigate(`/orders/${order.id}`);
    } catch (err: unknown) {
      const detail =
        // @ts-expect-error axios error shape
        err?.response?.data?.detail ?? "Не удалось оформить заказ";
      message.error(detail);
    } finally {
      setSubmitting(false);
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
    <div style={{ maxWidth: 1100, margin: "0 auto" }}>
      <Title level={2} style={{ marginBottom: 24 }}>
        Корзина
      </Title>

      {items.length === 0 ? (
        <Card style={{ textAlign: "center", padding: "40px 0" }}>
          <Empty description="Корзина пуста" />
          <Button
            type="primary"
            style={{ marginTop: 16, background: "#1f4d3a" }}
            onClick={() => navigate("/")}
          >
            Перейти в каталог
          </Button>
        </Card>
      ) : (
        <>
          <Card style={{ borderRadius: 12 }}>
            <div style={{ marginBottom: 12 }}>
              <Checkbox
                checked={items.length > 0 && selectedIds.size === items.length}
                indeterminate={selectedIds.size > 0 && selectedIds.size < items.length}
                onChange={(e) => toggleAll(e.target.checked)}
              >
                Все
              </Checkbox>
            </div>

            <Table<CartItem>
              rowKey="id"
              dataSource={items}
              pagination={false}
              rowSelection={{
                selectedRowKeys: Array.from(selectedIds),
                hideSelectAll: true,
                onSelect: (record, selected) => {
                  setSelectedIds((prev) => {
                    const next = new Set(prev);
                    if (selected) next.add(record.id);
                    else next.delete(record.id);
                    return next;
                  });
                },
                onSelectAll: (selected, _selectedRows, changeRows) => {
                  setSelectedIds((prev) => {
                    const next = new Set(prev);
                    changeRows.forEach((row) => {
                      if (selected) next.add(row.id);
                      else next.delete(row.id);
                    });
                    return next;
                  });
                },
              }}
              columns={[
                {
                  title: "Товар",
                  dataIndex: "product_name",
                  render: (name: string, item) => (
                    <div>
                      <div style={{ fontWeight: 600 }}>{name}</div>
                      <div style={{ fontSize: 12, color: "#8c8c8c" }}>
                        Размер: {item.size}
                      </div>
                    </div>
                  ),
                },
                {
                  title: "Цена",
                  dataIndex: "price",
                  width: 140,
                  render: (price: string) => formatPrice(price),
                },
                {
                  title: "Количество",
                  dataIndex: "quantity",
                  width: 160,
                  render: (qty: number, item) => (
                    <Space>
                      <Button
                        size="small"
                        onClick={() => handleQuantityChange(item, qty - 1)}
                        disabled={qty <= 1}
                      >
                        −
                      </Button>
                      <span style={{ minWidth: 32, textAlign: "center" }}>
                        {qty} шт.
                      </span>
                      <Button
                        size="small"
                        onClick={() => handleQuantityChange(item, qty + 1)}
                      >
                        +
                      </Button>
                    </Space>
                  ),
                },
                {
                  title: "Сумма",
                  dataIndex: "subtotal",
                  width: 140,
                  render: (subtotal: string) => (
                    <Text strong>{formatPrice(subtotal)}</Text>
                  ),
                },
                {
                  title: "",
                  width: 60,
                  render: (_: unknown, item) => (
                    <Button
                      type="text"
                      danger
                      icon={<DeleteOutlined />}
                      onClick={() => handleDelete(item)}
                    />
                  ),
                },
              ]}
            />
          </Card>

          <Divider />

          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              alignItems: "center",
              gap: 24,
            }}
          >
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 13, color: "#595959" }}>
                Выбрано позиций: {selectedItems.length}
              </div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "#1f4d3a" }}>
                {formatPrice(selectedTotal)}
              </div>
            </div>
            <Button
              type="primary"
              size="large"
              icon={<ShoppingOutlined />}
              disabled={selectedItems.length === 0}
              onClick={openCheckout}
              style={{
                background: selectedItems.length === 0 ? "#a8c3b5" : "#1f4d3a",
                borderColor: selectedItems.length === 0 ? "#a8c3b5" : "#1f4d3a",
                color: selectedItems.length === 0 ? "#ffffff" : "#ffffff",
                height: 48,
                fontWeight: 600,
              }}
            >
              Оформить заказ
            </Button>
          </div>
        </>
      )}

      <Modal
        title="Оформление заказа"
        open={checkoutOpen}
        onCancel={() => setCheckoutOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={submitting}
        okText="Подтвердить"
        cancelText="Отмена"
        destroyOnHidden
      >
        <Form<CheckoutForm>
          form={form}
          layout="vertical"
          onFinish={handleCheckout}
          initialValues={{
            contact_name: user?.full_name ?? "",
            contact_phone: formatPhone(user?.phone ?? ""),
          }}
        >
          <Form.Item
            label="ФИО получателя"
            name="contact_name"
            rules={[{ required: true, message: "Введите имя" }]}
          >
            <Input placeholder="Иван Иванов" />
          </Form.Item>
          <Form.Item
            label="Телефон"
            name="contact_phone"
            getValueFromEvent={(e) => formatPhone(e.target.value)}
            rules={[{ required: true, message: "Введите телефон" }]}
          >
            <Input placeholder="+7 (900) 000-00-00" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
