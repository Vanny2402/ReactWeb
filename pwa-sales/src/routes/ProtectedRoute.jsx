import { Navigate, Outlet } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import api, { refreshCsrfToken } from "../api/api";

export default function ProtectedRoute() {
  const { isLoading, isError, error } = useQuery({
    queryKey: ["auth", "session"],
    queryFn: async () => {
      const response = await api.get("/auth/session");
      await refreshCsrfToken();
      return response.data;
    },
    retry: false,
    staleTime: 30_000,
  });

  if (isLoading) {
    return <div className="p-4 text-center">Checking session...</div>;
  }

  if (isError && error.response?.status === 401) {
    return <Navigate to="/" replace />;
  }

  if (isError) {
    return <div className="p-4 text-center text-red-600">Could not verify your session.</div>;
  }

  return <Outlet />;
}
