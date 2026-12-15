import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Card,
  Col,
  Empty,
  Input,
  InputNumber,
  Pagination,
  Row,
  Select,
  Space,
  Spin,
  Tag,
  Typography,
} from "antd";
import { ShoppingOutlined } from "@ant-design/icons";
import { useNavigate } from "react-router-dom";

import { catalogApi, type ProductListParams } from "@/api/catalog";
import { formatPrice } from "@/utils/format";
import type { Product } from "@/types/catalog";

const { Title, Text } = Typography;

const COMMON_SIZES = [
  "35", "36", "37", "38", "39", "40", "41", "42", "43", "44", "45", "46", "47", "48",
];

export default function CatalogPage() {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [brandId, setBrandId] = useState<string | undefined>();
  const [categoryId, setCategoryId] = useState<string | undefined>();
  const [size, setSize] = useState<string | undefined>();
  const [minPrice, setMinPrice] = useState<number | null>(null);
  const [maxPrice, setMaxPrice] = useState<number | null>(null);
  const [inStock, setInStock] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 12;

  const params: ProductListParams = {
    q: q.trim() || undefined,
    brand_id: brandId,
    category_id: categoryId,
    size,
    min_price: minPrice ?? undefined,
    max_price: maxPrice ?? undefined,
    in_stock: inStock || undefined,
    page,
    page_size: pageSize,
  };

  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: catalogApi.listCategories,
  });

  const { data: brands = [] } = useQuery({
    queryKey: ["brands"],
    queryFn: catalogApi.listBrands,
  });

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ["products", params],
    queryFn: () => catalogApi.listProducts(params),
  });

  const brandMap = new Map(brands.map((b) => [b.id, b.name]));
  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));

  const products = data?.items ?? [];
  const total = data?.total ?? 0;

  const resetPage = () => setPage(1);

  return (
    <div style={{ maxWidth: 1280, margin: "0 auto", padding: "32px 24px" }}>
      <div style={{ marginBottom: 24 }}>
        <Title level={2} style={{ marginBottom: 4 }}>
          Каталог обуви
        </Title>
        <Text type="secondary">
          Выбирайте модели, фильтруйте по бренду, размеру и цене.
        </Text>
      </div>

      {/* Фильтры */}
      <Card
        style={{
          marginBottom: 24,
          borderRadius: 12,
          boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
        }}
        bodyStyle={{ padding: 16 }}
      >
        <Space wrap size="middle" style={{ width: "100%" }}>
          <Input.Search
            placeholder="Поиск по названию..."
            allowClear
            style={{ width: 260 }}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              resetPage();
            }}
            onSearch={resetPage}
          />

          <Select
            placeholder="Категория"
            allowClear
            style={{ width: 180 }}
            value={categoryId}
            onChange={(v) => {
              setCategoryId(v);
              resetPage();
            }}
            options={categories.map((c) => ({ value: c.id, label: c.name }))}
          />

          <Select
            placeholder="Бренд"
            allowClear
            style={{ width: 180 }}
            value={brandId}
            onChange={(v) => {
              setBrandId(v);
              resetPage();
            }}
            options={brands.map((b) => ({ value: b.id, label: b.name }))}
          />

          <Select
            placeholder="Размер"
            allowClear
            style={{ width: 120 }}
            value={size}
            onChange={(v) => {
              setSize(v);
              resetPage();
            }}
            options={COMMON_SIZES.map((s) => ({ value: s, label: s }))}
          />

          <Space>
            <InputNumber
              placeholder="Цена от"
              min={0}
              style={{ width: 120 }}
              value={minPrice ?? undefined}
              onChange={(v) => {
                setMinPrice(v);
                resetPage();
              }}
            />
            <InputNumber
              placeholder="до"
              min={0}
              style={{ width: 120 }}
              value={maxPrice ?? undefined}
              onChange={(v) => {
                setMaxPrice(v);
                resetPage();
              }}
            />
          </Space>

          <Tag.CheckableTag
            checked={inStock}
            onChange={(checked) => {
              setInStock(checked);
              resetPage();
            }}
            style={{
              padding: "6px 12px",
              border: "1px solid #d9d9d9",
              borderRadius: 6,
            }}
          >
            Только в наличии
          </Tag.CheckableTag>
        </Space>
      </Card>

      {/* Список товаров */}
      {isLoading ? (
        <div style={{ textAlign: "center", padding: "80px 0" }}>
          <Spin size="large" />
        </div>
      ) : products.length === 0 ? (
        <Empty description="Товары не найдены" style={{ padding: "60px 0" }} />
      ) : (
        <>
          <Row gutter={[20, 20]}>
            {products.map((product) => (
              <Col
                key={product.id}
                xs={24}
                sm={12}
                md={8}
                lg={6}
              >
                <ProductCard
                  product={product}
                  brandName={brandMap.get(product.brand_id)}
                  categoryName={categoryMap.get(product.category_id)}
                  onClick={() => navigate(`/products/${product.id}`)}
                />
              </Col>
            ))}
          </Row>

          <div style={{ textAlign: "center", marginTop: 32 }}>
            <Pagination
              current={page}
              pageSize={pageSize}
              total={total}
              showSizeChanger={false}
              onChange={setPage}
              hideOnSinglePage={total <= pageSize}
            />
          </div>
        </>
      )}

      {isFetching && !isLoading && (
        <div style={{ textAlign: "center", marginTop: 8 }}>
          <Spin size="small" />
        </div>
      )}
    </div>
  );
}

interface ProductCardProps {
  product: Product;
  brandName?: string;
  categoryName?: string;
  onClick: () => void;
}

function ProductCard({
  product,
  brandName,
  categoryName,
  onClick,
}: ProductCardProps) {
  const hasStock = product.sizes.some((s) => s.stock > 0);
  const sizeList = product.sizes.map((s) => s.size).join(", ");

  return (
    <Card
      hoverable
      onClick={onClick}
      style={{ borderRadius: 12, overflow: "hidden" }}
      cover={
        <div
          style={{
            height: 200,
            background: "#f5f5f5",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
          }}
        >
          {product.thumbnail_key ? (
            <img
              src={`/api/v1/products/${product.id}/thumbnail`}
              alt={product.name}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                display: "block",
              }}
            />
          ) : (
            <ShoppingOutlined style={{ fontSize: 48, color: "#d9d9d9" }} />
          )}
        </div>
      }
      bodyStyle={{ padding: 16 }}
    >
      <div
        style={{
          fontSize: 12,
          color: "#8c8c8c",
          marginBottom: 4,
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis",
        }}
      >
        {brandName || "—"} · {categoryName || "—"}
      </div>
      <div
        style={{
          fontSize: 15,
          fontWeight: 600,
          marginBottom: 8,
          minHeight: 44,
          display: "-webkit-box",
          WebkitLineClamp: 2,
          WebkitBoxOrient: "vertical",
          overflow: "hidden",
        }}
      >
        {product.name}
      </div>
      <div
        style={{
          fontSize: 18,
          fontWeight: 700,
          color: "#1f4d3a",
          marginBottom: 8,
        }}
      >
        {formatPrice(product.price)}
      </div>
      <div
        style={{
          fontSize: 12,
          color: hasStock ? "#52c41a" : "#ff4d4f",
          marginBottom: 4,
        }}
      >
        {hasStock ? "В наличии" : "Нет в наличии"}
      </div>
      {sizeList && (
        <div
          style={{
            fontSize: 11,
            color: "#8c8c8c",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
          title={sizeList}
        >
          Размеры: {sizeList}
        </div>
      )}
    </Card>
  );
}
