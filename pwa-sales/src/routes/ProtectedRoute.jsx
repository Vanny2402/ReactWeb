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
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-white">
        <div className="text-center text-slate-600">
          សូមរង់ចាំ
        </div>
      </div>
    );
  }

  if (isError && error.response?.status === 401) {
    return <Navigate to="/" replace />;
  }

  if (isError) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-white">
        <div className="text-center text-red-600">
          សូមរងចាំ
        </div>
      </div>
    );
  }

  return <Outlet />;
}
