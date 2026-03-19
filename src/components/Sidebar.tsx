"use client";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { Layers, MessageSquare, User, Bell, LogOut, Settings } from "lucide-react";
import { useState, useEffect } from "react";
import { api } from "@/lib/api";

const navItems = [
  { href: "/discover", icon: Layers, label: "Discover" },
  { href: "/messages", icon: MessageSquare, label: "Messages" },
  { href: "/profile", icon: User, label: "Profile" },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    api.notifications(true).then((n) => setUnread(n.unread_count)).catch(() => {});
    const t = setInterval(() => {
      api.notifications(true).then((n) => setUnread(n.unread_count)).catch(() => {});
    }, 30000);
    return () => clearInterval(t);
  }, []);

  function handleLogout() {
    logout();
    router.replace("/login");
  }

  const initials = user?.email?.slice(0, 2).toUpperCase() ?? "?";

  return (
    <aside
      style={{
        width: 240,
        minWidth: 240,
        height: "100vh",
        background: "#0A0E1A",
        display: "flex",
        flexDirection: "column",
        padding: "0",
        borderRight: "1px solid rgba(255,255,255,0.05)",
      }}
    >
      {/* Logo */}
      <div
        style={{
          padding: "28px 24px 20px",
          borderBottom: "1px solid rgba(255,255,255,0.06)",
        }}
      >
        <span
          style={{
            fontSize: 26,
            fontWeight: 700,
            color: "white",
            letterSpacing: "-0.8px",
            cursor: "pointer",
          }}
          onClick={() => router.push("/discover")}
        >
          hired
          <span style={{ color: "#1D9E75" }}>.</span>
        </span>
        <div
          style={{
            marginTop: 4,
            fontSize: 11,
            fontWeight: 500,
            color: "#3D4460",
            letterSpacing: "0.08em",
            textTransform: "uppercase",
          }}
        >
          {user?.role === "employer" ? "Employer" : "Job Seeker"}
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: "16px 12px" }}>
        {navItems.map(({ href, icon: Icon, label }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          return (
            <button
              key={href}
              onClick={() => router.push(href)}
              style={{
                width: "100%",
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "10px 14px",
                borderRadius: 10,
                border: "none",
                background: active ? "rgba(29, 158, 117, 0.12)" : "transparent",
                color: active ? "#1D9E75" : "#8B90A0",
                fontFamily: "inherit",
                fontSize: 14,
                fontWeight: active ? 600 : 500,
                cursor: "pointer",
                textAlign: "left",
                transition: "all 0.15s",
                marginBottom: 2,
                position: "relative",
              }}
              onMouseEnter={(e) => {
                if (!active) e.currentTarget.style.background = "rgba(255,255,255,0.04)";
              }}
              onMouseLeave={(e) => {
                if (!active) e.currentTarget.style.background = "transparent";
              }}
            >
              <Icon size={18} strokeWidth={active ? 2.5 : 2} />
              {label}
              {label === "Messages" && unread > 0 && (
                <span
                  style={{
                    marginLeft: "auto",
                    background: "#1D9E75",
                    color: "white",
                    fontSize: 11,
                    fontWeight: 700,
                    borderRadius: 20,
                    padding: "2px 7px",
                    minWidth: 18,
                    textAlign: "center",
                  }}
                >
                  {unread}
                </span>
              )}
              {active && (
                <span
                  style={{
                    position: "absolute",
                    left: 0,
                    top: "50%",
                    transform: "translateY(-50%)",
                    width: 3,
                    height: 20,
                    background: "#1D9E75",
                    borderRadius: "0 3px 3px 0",
                  }}
                />
              )}
            </button>
          );
        })}

        {/* Divider */}
        <div style={{ height: 1, background: "rgba(255,255,255,0.06)", margin: "12px 0" }} />

        <button
          style={{
            width: "100%",
            display: "flex",
            alignItems: "center",
            gap: 12,
            padding: "10px 14px",
            borderRadius: 10,
            border: "none",
            background: "transparent",
            color: "#8B90A0",
            fontFamily: "inherit",
            fontSize: 14,
            fontWeight: 500,
            cursor: "pointer",
            textAlign: "left",
          }}
        >
          <Settings size={18} strokeWidth={2} />
          Settings
        </button>
      </nav>

      {/* User footer */}
      <div
        style={{
          padding: "16px 12px",
          borderTop: "1px solid rgba(255,255,255,0.06)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: "10px 14px",
            borderRadius: 10,
          }}
        >
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: "50%",
              background: "linear-gradient(135deg, #1D9E75, #157a5a)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "white",
              fontSize: 13,
              fontWeight: 700,
              flexShrink: 0,
            }}
          >
            {initials}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div
              style={{
                color: "#E0E4F0",
                fontSize: 13,
                fontWeight: 600,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {user?.email}
            </div>
            <div style={{ color: "#3D4460", fontSize: 11, marginTop: 1 }}>
              {user?.role === "employer" ? "Employer" : "Job Seeker"}
            </div>
          </div>
          <button
            onClick={handleLogout}
            style={{
              background: "none",
              border: "none",
              color: "#3D4460",
              cursor: "pointer",
              padding: 4,
              borderRadius: 6,
              display: "flex",
              alignItems: "center",
              transition: "color 0.15s",
            }}
            title="Sign out"
            onMouseEnter={(e) => (e.currentTarget.style.color = "#EF4444")}
            onMouseLeave={(e) => (e.currentTarget.style.color = "#3D4460")}
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </aside>
  );
}
