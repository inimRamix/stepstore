import { App, Button, Card, Form, Input, Typography } from "antd";
import { useState } from "react";

import { useAuthStore } from "@/store/auth";

const { Title, Text } = Typography;

interface FormValues {
  full_name: string;
  phone: string;
}

export default function ProfilePage() {
  const { message } = App.useApp();
  const user = useAuthStore((s) => s.user);
  const updateProfile = useAuthStore((s) => s.updateProfile);
  const [loading, setLoading] = useState(false);

  const onFinish = async (values: FormValues) => {
    setLoading(true);
    try {
      await updateProfile({
        full_name: values.full_name.trim() || null,
        phone: values.phone.trim() || null,
      });
      message.success("Профиль сохранён");
    } catch {
      message.error("Не удалось сохранить профиль");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 600, margin: "0 auto" }}>
      <Title level={2} style={{ marginBottom: 4 }}>
        Профиль
      </Title>
      <Text type="secondary">
        Эти данные подставляются при оформлении заказа.
      </Text>

      <Card style={{ borderRadius: 12, marginTop: 24 }}>
        <Form<FormValues>
          layout="vertical"
          onFinish={onFinish}
          initialValues={{
            full_name: user?.full_name ?? "",
            phone: user?.phone ?? "",
          }}
        >
          <Form.Item label="Email">
            <Input value={user?.email} disabled />
          </Form.Item>

          <Form.Item
            label="ФИО"
            name="full_name"
            rules={[{ max: 255, message: "Слишком длинное значение" }]}
          >
            <Input placeholder="Иван Иванов" />
          </Form.Item>

          <Form.Item
            label="Телефон"
            name="phone"
            rules={[{ max: 50, message: "Слишком длинное значение" }]}
          >
            <Input placeholder="+7 (900) 000-00-00" />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" loading={loading}>
              Сохранить
            </Button>
          </Form.Item>
        </Form>
      </Card>
    </div>
  );
}
