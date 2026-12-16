import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { App, Button, Card, InputNumber, Space, Spin, Tag, Typography, Result } from "antd";
import { ArrowLeftOutlined, ShoppingCartOutlined } from "@ant-design/icons";
import { useNavigate, useParams } from "react-router-dom";

import { catalogApi } from "@/api/catalog";
import { cartApi } from "@/api/cart";
import { useAuthStore } from "@/store/auth";
import { formatPrice } from "@/utils/format";

const { Title, Text, Paragraph } = Typography;

export default function ProductPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { message } = App.useApp();

  const token = useAuthStore((s) => s.token);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);

  const { data: product, isLoading } = useQuery({
    queryKey: ["product", id],
    queryFn: () => catalogApi.getProduct(id!),
    enabled: Boolean(id),
  });

  const { data: brands = [] } = useQuery({
    queryKey: ["brands"],
    queryFn: catalogApi.listBrands,
  });

  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: catalogApi.listCategories,
  });

  if (isLoading) {
    return (
      <div style={{ textAlign: "center", padding: "80px 0" }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!product) {
    return (
      <div style={{ maxWidth: 1280, margin: "0 auto", padding: "48px 24px" }}>
        <Result
          status="404"
          title="Такого товара нет"
          subTitle="Возможно, продавец удалил его или в ссылке ошибка."
          extra={
            <Button type="primary" onClick={() => navigate("/")}>
              В каталог
            </Button>
          }
        />
      </div>
    );
  }

  const brandName = brands.find((b) => b.id === product.brand_id)?.name ?? "—";
  const categoryName =
    categories.find((c) => c.id === product.category_id)?.name ?? "—";

  const selectedSizeEntry = product.sizes.find(
    (s) => s.size === selectedSize,
  );
  const maxQuantity = selectedSizeEntry?.stock ?? 0;
  const canAdd =
    Boolean(selectedSize) && maxQuantity > 0 && quantity >= 1 && quantity <= maxQuantity;

  const handleAddToCart = async () => {
    if (!token) {
      message.warning("Войдите, чтобы добавить товар в корзину");
      navigate("/login");
      return;
    }
    if (!selectedSize) {
      message.warning("Выберите размер");
      return;
    }
    setAdding(true);
    try {
      await cartApi.addItem(product.id, selectedSize, quantity);
      message.success("Товар добавлен в корзину");
    } catch (err: unknown) {
      const detail =
        // @ts-expect-error axios error shape
        err?.response?.data?.detail ?? "Не удалось добавить товар";
      message.error(detail);
    } finally {
      setAdding(false);
    }
  };

  return (
    <div style={{ maxWidth: 1280, margin: "0 auto", padding: "32px 24px" }}>
      <Button
        type="text"
        icon={<ArrowLeftOutlined />}
        onClick={() => navigate("/")}
        style={{ marginBottom: 16 }}
      >
        В каталог
      </Button>

      <Card style={{ borderRadius: 12, overflow: "hidden" }}>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 32,
          }}
        >
          {/* Изображение */}
          <div
            style={{
              flex: "1 1 380px",
              maxWidth: 520,
              minHeight: 380,
              background: "#f5f5f5",
              borderRadius: 12,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              overflow: "hidden",
            }}
          >
            {product.image_key ? (
              <img
                src={`/api/v1/products/${product.id}/image`}
                alt={product.name}
                style={{
                  width: "100%",
                  height: "100%",
                  maxHeight: 520,
                  objectFit: "contain",
                  display: "block",
                }}
              />
            ) : (
              <ShoppingCartOutlined
                style={{ fontSize: 64, color: "#d9d9d9" }}
              />
            )}
          </div>

          {/* Информация */}
          <div style={{ flex: "1 1 380px", minWidth: 300 }}>
            <Space size="small" style={{ marginBottom: 8 }}>
              <Tag>{categoryName}</Tag>
              <Tag color="green">{brandName}</Tag>
            </Space>

            <Title level={2} style={{ marginTop: 0, marginBottom: 8 }}>
              {product.name}
            </Title>

            <div
              style={{
                fontSize: 28,
                fontWeight: 700,
                color: "#1f4d3a",
                marginBottom: 16,
              }}
            >
              {formatPrice(product.price)}
            </div>

            {product.description && (
              <Paragraph type="secondary" style={{ fontSize: 14, lineHeight: 1.6 }}>
                {product.description}
              </Paragraph>
            )}

            {/* Выбор размера */}
            <div style={{ marginTop: 20 }}>
              <Text strong style={{ display: "block", marginBottom: 8 }}>
                Размер:
              </Text>
              <Space wrap>
                {product.sizes.length === 0 ? (
                  <Text type="secondary">Нет доступных размеров</Text>
                ) : (
                  product.sizes.map((s) => {
                    const out = s.stock <= 0;
                    const active = selectedSize === s.size;
                    return (
                      <Button
                        key={s.size}
                        type={active ? "primary" : "default"}
                        disabled={out}
                        onClick={() => {
                          setSelectedSize(s.size);
                          setQuantity(1);
                        }}
                        style={
                          active
                            ? { background: "#1f4d3a", borderColor: "#1f4d3a" }
                            : undefined
                        }
                      >
                        {s.size}
                        {out ? " (нет)" : ` (${s.stock})`}
                      </Button>
                    );
                  })
                )}
              </Space>
            </div>

            {/* Количество */}
            {selectedSizeEntry && selectedSizeEntry.stock > 0 && (
              <div style={{ marginTop: 20 }}>
                <Text strong style={{ display: "block", marginBottom: 8 }}>
                  Количество:
                </Text>
                <InputNumber
                  min={1}
                  max={maxQuantity}
                  value={quantity}
                  onChange={(v) => setQuantity(v ?? 1)}
                  style={{ width: 120 }}
                />
                <Text type="secondary" style={{ marginLeft: 12, fontSize: 12 }}>
                  В наличии: {maxQuantity}
                </Text>
              </div>
            )}

            {/* Кнопка */}
            <Button
              type="primary"
              size="large"
              icon={<ShoppingCartOutlined />}
              loading={adding}
              disabled={!canAdd}
              onClick={handleAddToCart}
              style={{
                marginTop: 24,
                background: canAdd ? "#1f4d3a" : undefined,
                borderColor: canAdd ? "#1f4d3a" : undefined,
                height: 48,
                fontWeight: 600,
              }}
            >
              {selectedSize ? "Добавить в корзину" : "Выберите размер"}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
