import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  App,
  Button,
  Card,
  Form,
  Image,
  Input,
  InputNumber,
  List,
  Modal,
  Popconfirm,
  Select,
  Space,
  Table,
  Tag,
  Typography,
  Upload,
} from "antd";
import {
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
  UploadOutlined,
} from "@ant-design/icons";
import type { UploadFile } from "antd";

import { api } from "@/api/client";
import {
  catalogApi,
  type ProductCreateInput,
  type ProductSizeInput,
} from "@/api/catalog";
import { formatPrice } from "@/utils/format";
import type { Brand, Category, Product } from "@/types/catalog";

const { Title, Text } = Typography;

interface ProductFormValues {
  name: string;
  description?: string;
  brand_id: string;
  category_id: string;
  price: number;
  sizes: ProductSizeInput[];
}

export default function AdminProductsPage() {
  const { message } = App.useApp();
  const queryClient = useQueryClient();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form] = Form.useForm<ProductFormValues>();
  const [imageFile, setImageFile] = useState<UploadFile | null>(null);
  const [saving, setSaving] = useState(false);

  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [brandModalOpen, setBrandModalOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newBrandName, setNewBrandName] = useState("");

  const { data: productsData, isLoading } = useQuery({
    queryKey: ["admin-products"],
    queryFn: () =>
      catalogApi.listProducts({ include_inactive: true, page_size: 100 }),
  });

  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: catalogApi.listCategories,
  });

  const { data: brands = [] } = useQuery({
    queryKey: ["brands"],
    queryFn: catalogApi.listBrands,
  });

  const brandMap = new Map(brands.map((b) => [b.id, b.name]));
  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));

  const products = productsData?.items ?? [];

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["admin-products"] });
    await queryClient.invalidateQueries({ queryKey: ["products"] });
  };

  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    setImageFile(null);
    setModalOpen(true);
  };

  const openEdit = (product: Product) => {
    setEditing(product);
    form.setFieldsValue({
      name: product.name,
      description: product.description ?? undefined,
      brand_id: product.brand_id,
      category_id: product.category_id,
      price: Number(product.price),
      sizes: product.sizes.map((s) => ({ size: s.size, stock: s.stock })),
    });
    setImageFile(null);
    setModalOpen(true);
  };

  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      setSaving(true);

      let product: Product;
      if (editing) {
        product = await catalogApi.updateProduct(editing.id, values);
      } else {
        product = await catalogApi.createProduct(
          values as ProductCreateInput,
        );
      }

      if (imageFile?.originFileObj) {
        await catalogApi.uploadProductImage(
          product.id,
          imageFile.originFileObj,
        );
      }

      message.success(editing ? "Товар обновлён" : "Товар создан");
      setModalOpen(false);
      setEditing(null);
      setImageFile(null);
      await refresh();
    } catch (err: unknown) {
      const detail =
        // @ts-expect-error axios error shape
        err?.response?.data?.detail ?? "Не удалось сохранить товар";
      if (typeof detail === "string") message.error(detail);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (product: Product, isActive: boolean) => {
    try {
      await catalogApi.updateProduct(product.id, { is_active: isActive });
      await refresh();
    } catch {
      message.error("Не удалось изменить статус");
    }
  };

  const handleDeleteProduct = async (product: Product) => {
    try {
      await catalogApi.deleteProduct(product.id);
      message.success("Товар удалён");
      await refresh();
    } catch (err: unknown) {
      const detail =
        // @ts-expect-error axios error shape
        err?.response?.data?.detail ?? "Не удалось удалить товар";
      message.error(detail);
    }
  };

  const handleCreateCategory = async () => {
    if (!newCategoryName.trim()) return;
    try {
      await catalogApi.createCategory(newCategoryName.trim());
      message.success("Категория создана");
      setNewCategoryName("");
      await queryClient.invalidateQueries({ queryKey: ["categories"] });
    } catch (err: unknown) {
      const detail =
        // @ts-expect-error axios error shape
        err?.response?.data?.detail ?? "Не удалось создать категорию";
      message.error(detail);
    }
  };

  const handleDeleteCategory = async (cat: Category) => {
    try {
      await api.delete(`/v1/categories/${cat.id}`);
      message.success("Категория удалена");
      await queryClient.invalidateQueries({ queryKey: ["categories"] });
    } catch (err: unknown) {
      const detail =
        // @ts-expect-error axios error shape
        err?.response?.data?.detail ?? "Не удалось удалить категорию";
      message.error(detail);
    }
  };

  const handleCreateBrand = async () => {
    if (!newBrandName.trim()) return;
    try {
      await catalogApi.createBrand(newBrandName.trim());
      message.success("Бренд создан");
      setNewBrandName("");
      await queryClient.invalidateQueries({ queryKey: ["brands"] });
    } catch (err: unknown) {
      const detail =
        // @ts-expect-error axios error shape
        err?.response?.data?.detail ?? "Не удалось создать бренд";
      message.error(detail);
    }
  };

  const handleDeleteBrand = async (brand: Brand) => {
    try {
      await api.delete(`/v1/brands/${brand.id}`);
      message.success("Бренд удалён");
      await queryClient.invalidateQueries({ queryKey: ["brands"] });
    } catch (err: unknown) {
      const detail =
        // @ts-expect-error axios error shape
        err?.response?.data?.detail ?? "Не удалось удалить бренд";
      message.error(detail);
    }
  };

  return (
    <div style={{ maxWidth: 1400, margin: "0 auto" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 24,
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div>
          <Title level={2} style={{ margin: 0 }}>
            Товары
          </Title>
          <Text type="secondary">Управление каталогом обуви.</Text>
        </div>
        <Space>
          <Button onClick={() => setCategoryModalOpen(true)}>
            Категории
          </Button>
          <Button onClick={() => setBrandModalOpen(true)}>Бренды</Button>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={openCreate}
          >
            Добавить товар
          </Button>
        </Space>
      </div>

      <Card style={{ borderRadius: 12 }}>
        <Table<Product>
          rowKey="id"
          loading={isLoading}
          dataSource={products}
          pagination={{ pageSize: 20 }}
          scroll={{ x: 1100 }}
          columns={[
            {
              title: "Фото",
              width: 80,
              render: (_, product) =>
                product.thumbnail_key ? (
                  <Image
                    src={`/api/v1/products/${product.id}/thumbnail`}
                    width={56}
                    height={56}
                    style={{ objectFit: "cover", borderRadius: 8 }}
                    preview={false}
                  />
                ) : (
                  <div
                    style={{
                      width: 56,
                      height: 56,
                      background: "#f5f5f5",
                      borderRadius: 8,
                    }}
                  />
                ),
            },
            {
              title: "Название",
              dataIndex: "name",
              render: (name: string, product) => (
                <div>
                  <div style={{ fontWeight: 600 }}>{name}</div>
                  {product.description && (
                    <div
                      style={{
                        fontSize: 12,
                        color: "#8c8c8c",
                        maxWidth: 320,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {product.description}
                    </div>
                  )}
                </div>
              ),
            },
            {
              title: "Бренд",
              dataIndex: "brand_id",
              width: 140,
              render: (id: string) => brandMap.get(id) ?? "—",
            },
            {
              title: "Категория",
              dataIndex: "category_id",
              width: 160,
              render: (id: string) => categoryMap.get(id) ?? "—",
            },
            {
              title: "Цена",
              dataIndex: "price",
              width: 120,
              render: (price: string) => formatPrice(price),
            },
            {
              title: "Размеры",
              width: 200,
              render: (_, product) => (
                <Space size={4} wrap>
                  {product.sizes.map((s) => (
                    <Tag
                      key={s.size}
                      color={s.stock > 0 ? "green" : "default"}
                    >
                      {s.size} ({s.stock})
                    </Tag>
                  ))}
                </Space>
              ),
            },
            {
              title: "Статус",
              width: 240,
              render: (_, product) => {
                const hasStock = product.sizes.some((s) => s.stock > 0);
                return (
                  <Space>
                    <Select
                      value={product.is_active}
                      style={{ width: 160 }}
                      onChange={(value) => handleToggleActive(product, value)}
                      options={[
                        { value: true, label: "В продаже" },
                        { value: false, label: "Снят с продажи" },
                      ]}
                    />
                    {product.is_active && !hasStock && (
                      <Tag color="orange">Нет в наличии</Tag>
                    )}
                  </Space>
                );
              },
            },
            {
              title: "",
              width: 100,
              render: (_, product) => (
                <Space size={4}>
                  <Button
                    type="text"
                    icon={<EditOutlined />}
                    onClick={() => openEdit(product)}
                  />
                  <Popconfirm
                    title="Удалить товар?"
                    description="Товар будет окончательно удалён. Это действие нельзя отменить."
                    okText="Удалить"
                    cancelText="Отмена"
                    okButtonProps={{ danger: true }}
                    onConfirm={() => handleDeleteProduct(product)}
                  >
                    <Button type="text" danger icon={<DeleteOutlined />} />
                  </Popconfirm>
                </Space>
              ),
            },
          ]}
        />
      </Card>

      {/* Модалка товара */}
      <Modal
        title={editing ? "Редактирование товара" : "Новый товар"}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={handleSave}
        confirmLoading={saving}
        okText="Сохранить"
        cancelText="Отмена"
        width={640}
        destroyOnClose
      >
        <Form<ProductFormValues>
          form={form}
          layout="vertical"
          initialValues={{ sizes: [{ size: "", stock: 0 }] }}
        >
          <Form.Item
            label="Название"
            name="name"
            rules={[{ required: true, message: "Введите название" }]}
          >
            <Input />
          </Form.Item>
          <Form.Item label="Описание" name="description">
            <Input.TextArea rows={3} />
          </Form.Item>
          <Space style={{ width: "100%" }} size="middle">
            <Form.Item
              label="Бренд"
              name="brand_id"
              rules={[{ required: true, message: "Выберите бренд" }]}
              style={{ flex: 1, minWidth: 200 }}
            >
              <Select
                options={brands.map((b) => ({ value: b.id, label: b.name }))}
                placeholder="Выберите бренд"
              />
            </Form.Item>
            <Form.Item
              label="Категория"
              name="category_id"
              rules={[{ required: true, message: "Выберите категорию" }]}
              style={{ flex: 1, minWidth: 200 }}
            >
              <Select
                options={categories.map((c) => ({
                  value: c.id,
                  label: c.name,
                }))}
                placeholder="Выберите категорию"
              />
            </Form.Item>
          </Space>
          <Form.Item
            label="Цена, ₽"
            name="price"
            rules={[{ required: true, message: "Введите цену" }]}
          >
            <InputNumber min={1} style={{ width: 200 }} />
          </Form.Item>

          <Form.Item label="Размеры и остатки">
            <Form.List name="sizes">
              {(fields, { add, remove }) => (
                <>
                  {fields.map((field) => (
                    <Space
                      key={field.key}
                      style={{ display: "flex", marginBottom: 8 }}
                    >
                      <Form.Item
                        name={[field.name, "size"]}
                        rules={[{ required: true, message: "Размер" }]}
                        style={{ marginBottom: 0 }}
                      >
                        <Input placeholder="42" style={{ width: 100 }} />
                      </Form.Item>
                      <Form.Item
                        name={[field.name, "stock"]}
                        rules={[{ required: true, message: "Остаток" }]}
                        style={{ marginBottom: 0 }}
                      >
                        <InputNumber
                          min={0}
                          placeholder="Остаток"
                          style={{ width: 120 }}
                        />
                      </Form.Item>
                      <Button
                        type="text"
                        danger
                        onClick={() => remove(field.name)}
                      >
                        Удалить
                      </Button>
                    </Space>
                  ))}
                  <Button
                    type="dashed"
                    onClick={() => add({ size: "", stock: 0 })}
                    block
                  >
                    + Добавить размер
                  </Button>
                </>
              )}
            </Form.List>
          </Form.Item>

          <Form.Item label="Изображение">
            <Upload
              listType="picture"
              maxCount={1}
              accept="image/*"
              beforeUpload={(file) => {
                setImageFile({
                  uid: file.uid,
                  name: file.name,
                  originFileObj: file,
                } as UploadFile);
                return false;
              }}
              fileList={imageFile ? [imageFile] : []}
              onRemove={() => setImageFile(null)}
            >
              <Button icon={<UploadOutlined />}>Выбрать файл</Button>
            </Upload>
          </Form.Item>
        </Form>
      </Modal>

      {/* Модалка категорий */}
      <Modal
        title="Категории"
        open={categoryModalOpen}
        onCancel={() => setCategoryModalOpen(false)}
        footer={null}
      >
        <Space style={{ marginBottom: 16, width: "100%" }}>
          <Input
            placeholder="Новая категория"
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            onPressEnter={handleCreateCategory}
          />
          <Button type="primary" onClick={handleCreateCategory}>
            Добавить
          </Button>
        </Space>
        <List
          size="small"
          bordered
          dataSource={categories}
          locale={{ emptyText: "Категорий пока нет" }}
          renderItem={(cat) => (
            <List.Item
              actions={[
                <Popconfirm
                  key="del"
                  title="Удалить категорию?"
                  onConfirm={() => handleDeleteCategory(cat)}
                >
                  <Button
                    type="text"
                    danger
                    size="small"
                    icon={<DeleteOutlined />}
                  />
                </Popconfirm>,
              ]}
            >
              {cat.name}
            </List.Item>
          )}
        />
      </Modal>

      {/* Модалка брендов */}
      <Modal
        title="Бренды"
        open={brandModalOpen}
        onCancel={() => setBrandModalOpen(false)}
        footer={null}
      >
        <Space style={{ marginBottom: 16, width: "100%" }}>
          <Input
            placeholder="Новый бренд"
            value={newBrandName}
            onChange={(e) => setNewBrandName(e.target.value)}
            onPressEnter={handleCreateBrand}
          />
          <Button type="primary" onClick={handleCreateBrand}>
            Добавить
          </Button>
        </Space>
        <List
          size="small"
          bordered
          dataSource={brands}
          locale={{ emptyText: "Брендов пока нет" }}
          renderItem={(brand) => (
            <List.Item
              actions={[
                <Popconfirm
                  key="del"
                  title="Удалить бренд?"
                  onConfirm={() => handleDeleteBrand(brand)}
                >
                  <Button
                    type="text"
                    danger
                    size="small"
                    icon={<DeleteOutlined />}
                  />
                </Popconfirm>,
              ]}
            >
              {brand.name}
            </List.Item>
          )}
        />
      </Modal>
    </div>
  );
}
