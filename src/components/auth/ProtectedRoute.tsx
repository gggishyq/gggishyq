import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuthStore } from "@/store/authStore";

export default function ProtectedRoute() {
  const auth = useAuthStore();
  const loc = useLocation();
  if (!auth.hydrated) return null;
  if (!auth.user || !auth.accessToken) {
    return <Navigate to="/auth/login" replace state={{ from: loc.pathname }} />;
  }
  return <Outlet />;
}
