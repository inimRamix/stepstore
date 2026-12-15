import { App, Button, Form, Input, Result } from "antd";
import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { authApi } from "@/api/auth";
import { useAuthStore } from "@/store/auth";
import AuthLayout from "@/components/AuthLayout";
import type { AdminActivateRequest } from "@/types/auth";

export default function ActivateAdminPage() {
  const { message } = App.useApp();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const setToken = useAuthStore((s) => s.setToken);
  const [loading, setLoading] = useState(false);

  const token = params.get("token");

  if (!token) {
    return (
      <Result
        status="error"
        title="Токен активации не найден"
        subTitle="Перейдите по ссылке из журнала сервера или запросите новую."
      />
    );
  }

  const onFinish = async (values: AdminActivateRequest) => {
    setLoading(true);
    try {
      const { access_token } = await authApi.activateAdmin(token, values);
      await setToken(access_token);
      message.success("Администратор создан");
      navigate("/admin/products", { replace: true });
    } catch (err: unknown) {
      const detail =
        // @ts-expect-error axios error shape
        err?.response?.data?.detail ?? "Не удалось активировать администратора";
      message.error(detail);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="Первичная настройка"
      title="Создание администратора"
      subtitle="Заполните данные, чтобы создать первую учётную запись."
    >
      <Form<AdminActivateRequest> layout="vertical" onFinish={onFinish} size="large">
        <Form.Item
          label="Электронная почта"
          name="email"
          rules={[
            { required: true, message: "Введите email" },
            { type: "email", message: "Некорректный email" },
          ]}
        >
          <Input placeholder="admin@stepstore.local" autoComplete="email" />
        </Form.Item>
        <Form.Item
          label="Пароль"
          name="password"
          rules={[
            { required: true, message: "Введите пароль" },
            { min: 8, message: "Минимум 8 символов" },
          ]}
        >
          <Input.Password autoComplete="new-password" />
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
            Создать администратора
          </Button>
        </Form.Item>
      </Form>
    </AuthLayout>
  );
}
