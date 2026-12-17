import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import api, { refreshCsrfToken } from "../api/api";

export default function Login() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleLogin = async (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const submittedUsername = String(formData.get("username") ?? "").trim();
    const submittedPassword = String(formData.get("password") ?? "");
    setError("");
    setIsSubmitting(true);

    try {
      await refreshCsrfToken();
      await api.post("/auth/login", {
        username: submittedUsername,
        password: submittedPassword,
      });
      await refreshCsrfToken();
      await queryClient.invalidateQueries({ queryKey: ["auth", "session"] });
      setError("");
      navigate("/customers", { replace: true });
    } catch (loginError) {
      if (loginError.response?.status === 401) {
        setError("ឈ្មោះអ្នកប្រើ ឬពាក្យសម្ងាត់មិនត្រឹមត្រូវ!");
      } else {
        console.error("Login request failed", {
          status: loginError.response?.status ?? null,
          code: loginError.code ?? null,
        });
        setError("មិនអាចភ្ជាប់ទៅម៉ាស៊ីនមេបានទេ!");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500">
      <div className="w-full max-w-md bg-white rounded-xl shadow-lg p-8 mx-4">
        <h2 className="text-2xl font-bold text-center mb-6">
          សូមស្វាគមន៍ 👋
        </h2>

        <form onSubmit={handleLogin} className="space-y-5">
          <input
            name="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="ឈ្មោះអ្នកប្រើ"
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            lang="en"
            className="w-full px-4 py-2 border rounded-lg"
            required
          />

          <input
            name="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="លេខកូដ"
            autoComplete="current-password"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            lang="en"
            className="w-full px-4 py-2 border rounded-lg"
            required
          />

          {error && <p className="text-red-500 text-sm">{error}</p>}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-indigo-600 text-white py-2 rounded-lg disabled:opacity-60"
          >
            {isSubmitting ? "កំពុងចូល..." : "ចូលប្រើ"}
          </button>
        </form>
      </div>
    </div>
  );
}
