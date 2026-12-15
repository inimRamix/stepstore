import { ReactNode } from "react";

interface Props {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  children: ReactNode;
}

export default function AuthLayout({
  eyebrow,
  title,
  subtitle,
  children,
}: Props) {
  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      {/* Левая панель бренда */}
      <div
        style={{
          flex: 1,
          background:
            "linear-gradient(135deg, #1f4d3a 0%, #143a2a 60%, #0e2a1f 100%)",
          color: "#fff",
          display: "flex",
          flexDirection: "column",
          padding: "48px 10px 48px clamp(56px, 6vw, 88px)",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Декоративные круги */}
        <div
          style={{
            position: "absolute",
            top: -120,
            right: -120,
            width: 360,
            height: 360,
            borderRadius: "50%",
            background: "rgba(255,255,255,0.04)",
          }}
        />
        <div
          style={{
            position: "absolute",
            bottom: -160,
            left: -80,
            width: 420,
            height: 420,
            borderRadius: "50%",
            background: "rgba(255,255,255,0.03)",
          }}
        />

        {/* Логотип сверху */}
        <div style={{ position: "relative", zIndex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                background: "#fff",
                color: "#1f4d3a",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 800,
                fontSize: 16,
                letterSpacing: 1,
              }}
            >
              SS
            </div>
            <div>
              <div style={{ fontSize: 18, fontWeight: 700 }}>StepStore</div>
              <div style={{ fontSize: 12, opacity: 0.7 }}>обувной магазин</div>
            </div>
          </div>
        </div>

        {/* Центральный текст */}
        <div
          style={{
            position: "relative",
            zIndex: 1,
            maxWidth: 420,
            marginTop: "auto",
            marginBottom: "auto",
          }}
        >
          <div
            style={{
              fontSize: 12,
              letterSpacing: 3,
              opacity: 0.7,
              marginBottom: 16,
            }}
          >
            {eyebrow?.toUpperCase() || "МАГАЗИН ОБУВИ"}
          </div>
          <div
            style={{
              fontSize: 36,
              fontWeight: 700,
              lineHeight: 1.2,
              marginBottom: 16,
            }}
          >
            Обувь, которая
            <br />
            идёт в ногу с вами
          </div>
          <div style={{ fontSize: 15, opacity: 0.8, lineHeight: 1.6 }}>
            Тысячи моделей, удобная корзина и быстрая доставка.
            Всё, что нужно для покупки обуви, в одном месте.
          </div>
        </div>
      </div>

      {/* Правая панель с формой */}
      <div
        style={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "flex-start",
          padding: "32px 32px 32px clamp(48px, 8vw, 120px)",
          background: "#fafafa",
        }}
      >
        <div style={{ width: "100%", maxWidth: 420 }}>
          {eyebrow && (
            <div
              style={{
                color: "#8c8c8c",
                fontSize: 11,
                letterSpacing: 2,
                marginBottom: 8,
              }}
            >
              {eyebrow.toUpperCase()}
            </div>
          )}
          <h1
            style={{
              fontSize: 32,
              fontWeight: 700,
              margin: "0 0 12px",
              color: "#1f1f1f",
            }}
          >
            {title}
          </h1>
          {subtitle && (
            <p
              style={{
                color: "#8c8c8c",
                marginBottom: 28,
                fontSize: 14,
                lineHeight: 1.6,
              }}
            >
              {subtitle}
            </p>
          )}
          {children}
        </div>
      </div>
    </div>
  );
}
