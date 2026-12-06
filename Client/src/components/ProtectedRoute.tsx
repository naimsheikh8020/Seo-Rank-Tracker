import { Navigate, Outlet } from "react-router-dom";
import Loading from "./Loading";
import useAuth from "../hooks/auth/use-auth";
import useAuthStore from "../stores/auth.store";

export default function ProtectedRoute() {
  const { isLoading } = useAuth();
  const user = useAuthStore((state) => state.user);

  if (isLoading) {
    return <Loading />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}