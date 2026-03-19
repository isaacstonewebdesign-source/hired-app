"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";

function LoginForm() {
  const { login, register } = useAuth();
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [role, setRole] = useState<"employer" | "employee">("employer");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (mode === "login") {
        await login(email, password);
      } else {
        await register(email, password, role);
      }
      router.replace("/discover");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        background: "linear-gradient(135deg, #0A0E1A 0%, #111929 100%)",
      }}
    >
      {/* Left brand panel */}
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "60px 80px",
          maxWidth: 560,
        }}
      >
        <div style={{ marginBottom: 60 }}>
          <span
            style={{
              fontSize: 38,
              fontWeight: 700,
              color: "white",
              letterSpacing: "-1px",
            }}
          >
            hired
            <span style={{ color: "#1D9E75" }}>.</span>
          </span>
        </div>
        <h1
          style={{
            fontSize: 42,
            fontWeight: 700,
            color: "white",
            lineHeight: 1.15,
            marginBottom: 20,
            letterSpacing: "-0.5px",
          }}
        >
          Find talent the way you
          <br />
          <span style={{ color: "#1D9E75" }}>find connections.</span>
        </h1>
        <p style={{ color: "#8B90A0", fontSize: 17, lineHeight: 1.6, maxWidth: 360 }}>
          Employers swipe on candidate profiles. Workers showcase their best selves.
          When there&apos;s a match — the conversation starts.
        </p>

        <div style={{ display: "flex", gap: 32, marginTop: 52 }}>
          {[
            { num: "4.2k+", label: "Candidates" },
            { num: "830+", label: "Companies" },
            { num: "12k+", label: "Matches made" },
          ].map((s) => (
            <div key={s.label}>
              <div style={{ fontSize: 24, fontWeight: 700, color: "#1D9E75" }}>{s.num}</div>
              <div style={{ fontSize: 13, color: "#8B90A0", marginTop: 2 }}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Right form panel */}
      <div
        style={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "40px",
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: 420,
            background: "white",
            borderRadius: 20,
            padding: "44px 40px",
            boxShadow: "0 24px 80px rgba(0,0,0,0.4)",
          }}
        >
          <h2
            style={{
              fontSize: 24,
              fontWeight: 700,
              color: "#0F1117",
              marginBottom: 6,
              letterSpacing: "-0.3px",
            }}
          >
            {mode === "login" ? "Welcome back" : "Create your account"}
          </h2>
          <p style={{ fontSize: 14, color: "#8B90A0", marginBottom: 28 }}>
            {mode === "login"
              ? "Sign in to continue to hired."
              : "Join the talent marketplace"}
          </p>

          {mode === "register" && (
            <div style={{ marginBottom: 20 }}>
              <label className="form-label">I am a</label>
              <div style={{ display: "flex", gap: 10 }}>
                {(["employer", "employee"] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRole(r)}
                    style={{
                      flex: 1,
                      padding: "10px",
                      borderRadius: 10,
                      border: `1.5px solid ${role === r ? "#1D9E75" : "#E8EAF0"}`,
                      background: role === r ? "#EAF7F2" : "white",
                      color: role === r ? "#1D9E75" : "#5A5F72",
                      fontWeight: 600,
                      fontSize: 14,
                      cursor: "pointer",
                      transition: "all 0.15s",
                      fontFamily: "inherit",
                      textTransform: "capitalize",
                    }}
                  >
                    {r === "employer" ? "🏢 Employer" : "👤 Job Seeker"}
                  </button>
                ))}
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: 16 }}>
              <label className="form-label">Email</label>
              <input
                className="input-base"
                type="email"
                placeholder="you@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div style={{ marginBottom: 24 }}>
              <label className="form-label">Password</label>
              <input
                className="input-base"
                type="password"
                placeholder="Min 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
              />
            </div>

            {error && (
              <div
                style={{
                  marginBottom: 16,
                  padding: "10px 14px",
                  background: "#FEF2F2",
                  border: "1px solid #FECACA",
                  borderRadius: 8,
                  color: "#EF4444",
                  fontSize: 14,
                }}
              >
                {error}
              </div>
            )}

            <button className="btn-primary" type="submit" disabled={loading} style={{ width: "100%" }}>
              {loading ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}
            </button>
          </form>

          <div
            style={{
              textAlign: "center",
              marginTop: 24,
              fontSize: 14,
              color: "#8B90A0",
            }}
          >
            {mode === "login" ? "Don't have an account? " : "Already have an account? "}
            <button
              onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}
              style={{
                background: "none",
                border: "none",
                color: "#1D9E75",
                fontWeight: 600,
                cursor: "pointer",
                fontSize: 14,
                fontFamily: "inherit",
              }}
            >
              {mode === "login" ? "Sign up" : "Sign in"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <AuthProvider>
      <LoginForm />
    </AuthProvider>
  );
}
