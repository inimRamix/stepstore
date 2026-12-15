import { App, Button, Form, Input, Typography } from "antd";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { useAuthStore } from "@/store/auth";
import type { LoginRequest } from "@/types/auth";
import AuthLayout from "@/components/AuthLayout";

const { Text } = Typography;

export default function LoginPage() {
  const { message } = App.useApp();
  const navigate = useNavigate();
  const login = useAuthStore((s) => s.login);
  const [loading, setLoading] = useState(false);

  const onFinish = async (values: LoginRequest) => {
    setLoading(true);
    try {
      await login(values);
      message.success("Вход выполнен");
      navigate("/", { replace: true });
    } catch {
      message.error("Неверный email или пароль");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="Рабочее пространство"
      title="Вход"
      subtitle="Войдите, чтобы продолжить покупки."
    >
      <Form<LoginRequest> layout="vertical" onFinish={onFinish} size="large">
        <Form.Item
          label="Электронная почта"
          name="email"
          rules={[
            { required: true, message: "Введите email" },
            { type: "email", message: "Некорректный email" },
          ]}
        >
          <Input placeholder="you@example.com" autoComplete="email" />
        </Form.Item>
        <Form.Item
          label="Пароль"
          name="password"
          rules={[{ required: true, message: "Введите пароль" }]}
        >
          <Input.Password autoComplete="current-password" />
        </Form.Item>
        <Form.Item>
          <Button
            type="primary"
            htmlType="submit"
            loading={loading}
            block
            size="large"
            style={{
              background: "#1f4d3a",
              borderColor: "#1f4d3a",
              height: 48,
              fontWeight: 600,
            }}
          >
            Войти
          </Button>
        </Form.Item>
      </Form>
      <div style={{ textAlign: "center", marginTop: 8 }}>
        <Text type="secondary">Нет аккаунта? </Text>
        <Link to="/register">Зарегистрироваться</Link>
      </div>
    </AuthLayout>
  );
}
