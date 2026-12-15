import AppLayout from "@/components/AppLayout";
import PublicLayout from "@/components/PublicLayout";
import { useAuthStore } from "@/store/auth";

export default function RootLayout() {
  const token = useAuthStore((s) => s.token);
  return token ? <AppLayout /> : <PublicLayout />;
}
