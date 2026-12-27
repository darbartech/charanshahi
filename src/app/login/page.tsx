"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "लगइन असफल भयो।");
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError("सर्भरमा जडान हुन सकेन। फेरि प्रयास गर्नुहोस्।");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-wrap">
      <div className="login-shell">
        <div className="login-panel">
          <div className="login-brand">
            <p className="login-kicker">होटल तथा बैंक्वेट</p>
            <h1>मर्मत व्यवस्थापन</h1>
            <p>एडमिन लगइन</p>
          </div>
          <form className="login-form" onSubmit={onSubmit}>
            {error && <div className="notice notice-error" role="alert">{error}</div>}
            <div className="field">
              <label htmlFor="password">पासवर्ड</label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
                disabled={loading}
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? "लगइन हुँदै..." : "लगइन"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
