import { App, Button, Form, Input, Typography } from "antd";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { useAuthStore } from "@/store/auth";
import type { RegisterRequest } from "@/types/auth";
import AuthLayout from "@/components/AuthLayout";

const { Text } = Typography;

interface FormValues extends RegisterRequest {
  confirm: string;
}

export default function RegisterPage() {
  const { message } = App.useApp();
  const navigate = useNavigate();
  const register = useAuthStore((s) => s.register);
  const [loading, setLoading] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);

  const onFinish = async (values: FormValues) => {
    setLoading(true);
    try {
      await register({
        email: values.email,
        password: values.password,
      });
      message.success("Регистрация выполнена");
      navigate("/", { replace: true });
    } catch (err: unknown) {
      const detail =
        // @ts-expect-error axios error shape
        err?.response?.data?.detail ?? "Не удалось зарегистрироваться";
      message.error(detail);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="Новый аккаунт"
      title="Регистрация"
      subtitle="Создайте аккаунт, чтобы оформлять заказы."
    >
      <Form<FormValues> layout="vertical" onFinish={onFinish} size="large">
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
          rules={[
            { required: true, message: "Введите пароль" },
            { min: 8, message: "Минимум 8 символов" },
          ]}
        >
          <Input.Password
            autoComplete="new-password"
            visibilityToggle={{
              visible: passwordVisible,
              onVisibleChange: setPasswordVisible,
            }}
          />
        </Form.Item>
        <Form.Item
          label="Подтвердите пароль"
          name="confirm"
          dependencies={["password"]}
          rules={[
            { required: true, message: "Подтвердите пароль" },
            ({ getFieldValue }) => ({
              validator(_, value) {
                if (!value || getFieldValue("password") === value) {
                  return Promise.resolve();
                }
                return Promise.reject(new Error("Пароли не совпадают"));
              },
            }),
          ]}
        >
          <Input.Password
            autoComplete="new-password"
            visibilityToggle={{
              visible: passwordVisible,
              onVisibleChange: setPasswordVisible,
            }}
          />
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
            Зарегистрироваться
          </Button>
        </Form.Item>
      </Form>
      <div style={{ textAlign: "center", marginTop: 8 }}>
        <Text type="secondary">Уже есть аккаунт? </Text>
        <Link to="/login">Войти</Link>
      </div>
    </AuthLayout>
  );
}
