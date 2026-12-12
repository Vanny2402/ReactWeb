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
  const [debugInfo, setDebugInfo] = useState(null);
  const debugEnabled =
    new URLSearchParams(window.location.search).get("debugLogin") === "1";

  const handleLogin = async (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const submittedUsername = String(formData.get("username") ?? "").trim();
    const submittedPassword = String(formData.get("password") ?? "");
    if (debugEnabled) {
      setDebugInfo({
        username: submittedUsername,
        usernameType: typeof submittedUsername,
        password: "[redacted]",
        passwordType: typeof submittedPassword,
        passwordLength: submittedPassword.length,
        apiBaseURL: api.defaults.baseURL,
        stage: "requesting CSRF token",
        responseStatus: "pending",
      });
    }
    setError("");
    setIsSubmitting(true);

    let stage = "requesting CSRF token";
    try {
      await refreshCsrfToken();
      stage = "submitting credentials";
      const response = await api.post("/auth/login", {
        username: submittedUsername,
        password: submittedPassword,
      });
      if (debugEnabled) {
        setDebugInfo((current) => ({
          ...current,
          stage,
          responseStatus: response.status,
        }));
      }
      stage = "refreshing CSRF token after login";
      await refreshCsrfToken();
      stage = "checking authenticated session";
      await queryClient.invalidateQueries({ queryKey: ["auth", "session"] });
      setError("");
      navigate("customers", { replace: true });
    } catch (loginError) {
      const status = loginError.response?.status;
      const errorDetails = status
        ? `HTTP ${status}${loginError.response?.statusText ? ` ${loginError.response.statusText}` : ""}`
        : `No HTTP response${loginError.code ? ` (${loginError.code})` : ""}`;
      if (debugEnabled) {
        setDebugInfo((current) => ({
          ...current,
          stage,
          responseStatus: status ?? "network error",
          error: errorDetails,
        }));
      }
      if (loginError.response?.status === 401) {
        setError("ឈ្មោះអ្នកប្រើ ឬពាក្យសម្ងាត់មិនត្រឹមត្រូវ!");
      } else {
        console.error("Login request failed", {
          stage,
          status: status ?? null,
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
            placeholder="Username"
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
            placeholder="Password"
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

        {debugEnabled && debugInfo && (
          <pre className="mt-4 overflow-x-auto rounded bg-gray-100 p-3 text-xs">
            {JSON.stringify(debugInfo, null, 2)}
          </pre>
        )}
      </div>
    </div>
  );
}
