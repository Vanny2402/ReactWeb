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
  const [copyStatus, setCopyStatus] = useState("");

  const handleLogin = async (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const submittedUsername = String(formData.get("username") ?? "").trim();
    const submittedPassword = String(formData.get("password") ?? "");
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
    setCopyStatus("");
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
      setDebugInfo((current) => ({
        ...current,
        stage,
        responseStatus: response.status,
      }));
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
      setDebugInfo((current) => ({
        ...current,
        stage,
        responseStatus: status ?? "network error",
        error: errorDetails,
      }));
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

  const copyDebugInfo = async () => {
    const report = JSON.stringify(debugInfo, null, 2);
    let copied = false;

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(report);
        copied = true;
      }
    } catch {
      copied = false;
    }

    if (!copied) {
      const textArea = document.createElement("textarea");
      textArea.value = report;
      textArea.setAttribute("readonly", "");
      textArea.style.position = "fixed";
      textArea.style.opacity = "0";
      document.body.appendChild(textArea);
      textArea.select();
      try {
        copied = document.execCommand("copy");
      } catch {
        copied = false;
      } finally {
        document.body.removeChild(textArea);
      }
    }

    setCopyStatus(copied ? "Diagnostic copied." : "Copy failed. Please select and copy the diagnostic text.");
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

        {error && debugInfo && (
          <div className="mt-4 space-y-2 rounded bg-gray-100 p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold">Login diagnostic (password redacted)</p>
              <button
                type="button"
                onClick={copyDebugInfo}
                className="rounded bg-gray-700 px-3 py-1 text-xs text-white"
              >
                Copy
              </button>
            </div>
            <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-words text-xs">
              {JSON.stringify(debugInfo, null, 2)}
            </pre>
            {copyStatus && <p className="text-xs">{copyStatus}</p>}
          </div>
        )}
      </div>
    </div>
  );
}
