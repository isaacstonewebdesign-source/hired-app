"use client";
import { useEffect, useState, useRef, useCallback, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Send, Search, ChevronRight, X, MapPin, Briefcase, ExternalLink } from "lucide-react";
import { api, Conversation, Message, EmployeeProfile } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { Avatar } from "@/components/discover/CandidateCard";

// ─── Thread List ────────────────────────────────────────────────
function ThreadList({
  selected,
  onSelect,
}: {
  selected: string | null;
  onSelect: (id: string) => void;
}) {
  const [threads, setThreads] = useState<Conversation[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    api.conversations().then(setThreads).catch(() => {}).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 10000);
    return () => clearInterval(t);
  }, [load]);

  const filtered = threads.filter((t) =>
    t.other_name.toLowerCase().includes(search.toLowerCase())
  );

  function timeAgo(date?: string) {
    if (!date) return "";
    const d = new Date(date);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return "now";
    if (diffMins < 60) return `${diffMins}m`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h`;
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  }

  return (
    <div
      style={{
        width: 300,
        flexShrink: 0,
        borderRight: "1px solid #E8EAF0",
        display: "flex",
        flexDirection: "column",
        background: "white",
        height: "100%",
      }}
    >
      {/* Header */}
      <div style={{ padding: "20px 20px 14px", borderBottom: "1px solid #E8EAF0" }}>
        <h2 style={{ fontSize: 18, fontWeight: 700, color: "#0F1117", marginBottom: 12 }}>
          Messages
        </h2>
        <div style={{ position: "relative" }}>
          <Search
            size={14}
            style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#B0B5C5" }}
          />
          <input
            className="input-base"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search conversations…"
            style={{ paddingLeft: 34, fontSize: 13 }}
          />
        </div>
      </div>

      {/* List */}
      <div style={{ flex: 1, overflow: "auto" }}>
        {loading ? (
          <div style={{ padding: 20, color: "#8B90A0", fontSize: 13, textAlign: "center" }}>
            Loading…
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: 32, textAlign: "center" }}>
            <div style={{ fontSize: 32, marginBottom: 12 }}>💬</div>
            <div style={{ fontSize: 14, fontWeight: 600, color: "#0F1117", marginBottom: 6 }}>
              No conversations yet
            </div>
            <div style={{ fontSize: 13, color: "#8B90A0" }}>
              Match with candidates to start messaging
            </div>
          </div>
        ) : (
          filtered.map((thread) => (
            <button
              key={thread.id}
              onClick={() => onSelect(thread.id)}
              style={{
                width: "100%",
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "14px 20px",
                background: selected === thread.id ? "#F0FDF8" : "transparent",
                border: "none",
                borderBottom: "1px solid #F1F3F8",
                cursor: "pointer",
                textAlign: "left",
                fontFamily: "inherit",
                transition: "background 0.1s",
                borderLeft: selected === thread.id ? "3px solid #1D9E75" : "3px solid transparent",
              }}
              onMouseEnter={(e) => {
                if (selected !== thread.id) e.currentTarget.style.background = "#F7F8FB";
              }}
              onMouseLeave={(e) => {
                if (selected !== thread.id) e.currentTarget.style.background = "transparent";
              }}
            >
              <div style={{ position: "relative", flexShrink: 0 }}>
                <Avatar name={thread.other_name} size={44} />
                {thread.unread_count > 0 && (
                  <span
                    style={{
                      position: "absolute",
                      top: -2,
                      right: -2,
                      width: 16,
                      height: 16,
                      borderRadius: "50%",
                      background: "#1D9E75",
                      border: "2px solid white",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 9,
                      fontWeight: 700,
                      color: "white",
                    }}
                  >
                    {thread.unread_count > 9 ? "9+" : thread.unread_count}
                  </span>
                )}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 3 }}>
                  <span
                    style={{
                      fontSize: 14,
                      fontWeight: thread.unread_count > 0 ? 700 : 600,
                      color: "#0F1117",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {thread.other_name}
                  </span>
                  <span style={{ fontSize: 11, color: "#B0B5C5", flexShrink: 0, marginLeft: 8 }}>
                    {timeAgo(thread.last_message_at ?? undefined)}
                  </span>
                </div>
                <div
                  style={{
                    fontSize: 12,
                    color: thread.unread_count > 0 ? "#5A5F72" : "#B0B5C5",
                    fontWeight: thread.unread_count > 0 ? 500 : 400,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {thread.last_message ?? "Start the conversation!"}
                </div>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
}

// ─── Chat Panel ─────────────────────────────────────────────────
function ChatPanel({
  conversationId,
  otherUserId,
  otherName,
  onTogglePeek,
  showPeek,
}: {
  conversationId: string;
  otherUserId: string;
  otherName: string;
  onTogglePeek: () => void;
  showPeek: boolean;
}) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const load = useCallback(() => {
    api.messages(conversationId).then(setMessages).catch(() => {});
  }, [conversationId]);

  useEffect(() => {
    setMessages([]);
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [load]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function send() {
    if (!input.trim() || sending) return;
    const text = input.trim();
    setInput("");
    setSending(true);
    try {
      const msg = await api.sendMessage(conversationId, text);
      setMessages((prev) => [...prev, msg]);
    } catch (e) {
      console.error(e);
      setInput(text);
    } finally {
      setSending(false);
    }
  }

  function groupedByDate() {
    const groups: { date: string; messages: Message[] }[] = [];
    messages.forEach((msg) => {
      const d = new Date(msg.created_at).toLocaleDateString("en-US", {
        weekday: "long",
        month: "short",
        day: "numeric",
      });
      const last = groups[groups.length - 1];
      if (last?.date === d) last.messages.push(msg);
      else groups.push({ date: d, messages: [msg] });
    });
    return groups;
  }

  function formatTime(iso: string) {
    return new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  }

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", background: "#F7F8FB" }}>
      {/* Chat header */}
      <div
        style={{
          padding: "16px 24px",
          background: "white",
          borderBottom: "1px solid #E8EAF0",
          display: "flex",
          alignItems: "center",
          gap: 12,
        }}
      >
        <Avatar name={otherName} size={40} />
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 15, fontWeight: 700, color: "#0F1117" }}>{otherName}</div>
          <div style={{ fontSize: 12, color: "#1D9E75", fontWeight: 500 }}>● Matched</div>
        </div>
        <button
          onClick={onTogglePeek}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            padding: "7px 12px",
            background: showPeek ? "#EAF7F2" : "white",
            border: `1.5px solid ${showPeek ? "#1D9E75" : "#E8EAF0"}`,
            borderRadius: 8,
            fontSize: 12,
            fontWeight: 600,
            color: showPeek ? "#1D9E75" : "#8B90A0",
            cursor: "pointer",
            fontFamily: "inherit",
            transition: "all 0.15s",
          }}
        >
          View profile
          <ChevronRight size={13} style={{ transform: showPeek ? "rotate(180deg)" : "none", transition: "transform 0.2s" }} />
        </button>
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflow: "auto", padding: "20px 24px" }}>
        {groupedByDate().map((group) => (
          <div key={group.date}>
            <div
              style={{
                textAlign: "center",
                marginBottom: 20,
                position: "relative",
              }}
            >
              <span
                style={{
                  fontSize: 11,
                  color: "#B0B5C5",
                  background: "#F7F8FB",
                  padding: "0 12px",
                  position: "relative",
                  zIndex: 1,
                }}
              >
                {group.date}
              </span>
              <div
                style={{
                  position: "absolute",
                  top: "50%",
                  left: 0,
                  right: 0,
                  height: 1,
                  background: "#E8EAF0",
                  zIndex: 0,
                }}
              />
            </div>
            {group.messages.map((msg, i) => {
              const isMe = msg.sender_id === user?.id;
              const showAvatar =
                !isMe &&
                (i === group.messages.length - 1 || group.messages[i + 1]?.sender_id !== msg.sender_id);
              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  style={{
                    display: "flex",
                    justifyContent: isMe ? "flex-end" : "flex-start",
                    alignItems: "flex-end",
                    gap: 8,
                    marginBottom: 4,
                  }}
                >
                  {!isMe && (
                    <div style={{ width: 28, flexShrink: 0 }}>
                      {showAvatar && <Avatar name={otherName} size={28} />}
                    </div>
                  )}
                  <div style={{ maxWidth: "60%" }}>
                    <div
                      style={{
                        padding: "10px 14px",
                        borderRadius: isMe ? "18px 18px 4px 18px" : "18px 18px 18px 4px",
                        background: isMe ? "#1D9E75" : "white",
                        color: isMe ? "white" : "#0F1117",
                        fontSize: 14,
                        lineHeight: 1.5,
                        boxShadow: isMe ? "none" : "0 2px 8px rgba(0,0,0,0.06)",
                        border: isMe ? "none" : "1px solid #E8EAF0",
                        wordBreak: "break-word",
                      }}
                    >
                      {msg.content}
                    </div>
                    <div
                      style={{
                        fontSize: 10,
                        color: "#B0B5C5",
                        marginTop: 3,
                        textAlign: isMe ? "right" : "left",
                        paddingLeft: isMe ? 0 : 4,
                        paddingRight: isMe ? 4 : 0,
                      }}
                    >
                      {formatTime(msg.created_at)}
                      {isMe && msg.is_read && " · Seen"}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div
        style={{
          padding: "16px 24px",
          background: "white",
          borderTop: "1px solid #E8EAF0",
          display: "flex",
          gap: 10,
          alignItems: "flex-end",
        }}
      >
        <textarea
          className="input-base"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
          placeholder={`Message ${otherName}…`}
          rows={1}
          style={{
            flex: 1,
            minHeight: 44,
            maxHeight: 120,
            resize: "none",
            lineHeight: 1.5,
            fontSize: 14,
          }}
        />
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={send}
          disabled={!input.trim() || sending}
          style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            border: "none",
            background: input.trim() ? "#1D9E75" : "#E8EAF0",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: input.trim() ? "pointer" : "not-allowed",
            transition: "background 0.15s",
            flexShrink: 0,
          }}
        >
          <Send size={18} color={input.trim() ? "white" : "#B0B5C5"} />
        </motion.button>
      </div>
    </div>
  );
}

// ─── Profile Peek Panel ─────────────────────────────────────────
function ProfilePeek({ userId, name, onClose }: { userId: string; name: string; onClose: () => void }) {
  const [profile, setProfile] = useState<EmployeeProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .publicProfile(userId)
      .then((r) => setProfile(r.profile as EmployeeProfile))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [userId]);

  return (
    <motion.div
      initial={{ x: 320, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 320, opacity: 0 }}
      transition={{ type: "spring", stiffness: 280, damping: 26 }}
      style={{
        width: 300,
        flexShrink: 0,
        borderLeft: "1px solid #E8EAF0",
        background: "white",
        display: "flex",
        flexDirection: "column",
        height: "100%",
        overflow: "auto",
      }}
    >
      {/* Header */}
      <div style={{ padding: "16px 20px", borderBottom: "1px solid #E8EAF0", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span style={{ fontSize: 14, fontWeight: 700, color: "#0F1117" }}>Profile</span>
        <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "#8B90A0", display: "flex" }}>
          <X size={16} />
        </button>
      </div>

      {loading ? (
        <div style={{ padding: 32, textAlign: "center", color: "#8B90A0", fontSize: 13 }}>Loading…</div>
      ) : !profile ? (
        <div style={{ padding: 32, textAlign: "center", color: "#8B90A0", fontSize: 13 }}>Profile unavailable</div>
      ) : (
        <div style={{ padding: 20 }}>
          {/* Avatar + name */}
          <div style={{ textAlign: "center", marginBottom: 20 }}>
            <Avatar name={name} size={70} />
            <h3 style={{ fontSize: 18, fontWeight: 700, color: "#0F1117", marginTop: 12, marginBottom: 4 }}>
              {profile.first_name} {profile.last_name}
            </h3>
            {profile.headline && (
              <p style={{ fontSize: 13, color: "#5A5F72", lineHeight: 1.4 }}>{profile.headline}</p>
            )}
          </div>

          {/* Meta */}
          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 20 }}>
            {profile.location && (
              <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#8B90A0" }}>
                <MapPin size={13} />
                {profile.location}
              </div>
            )}
            {profile.years_of_experience !== undefined && (
              <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#8B90A0" }}>
                <Briefcase size={13} />
                {profile.years_of_experience} years experience
              </div>
            )}
          </div>

          {/* Bio */}
          {profile.bio && (
            <div style={{ marginBottom: 20 }}>
              <div className="form-label" style={{ marginBottom: 6 }}>About</div>
              <p style={{ fontSize: 13, color: "#5A5F72", lineHeight: 1.6 }}>{profile.bio}</p>
            </div>
          )}

          {/* Skills */}
          {profile.skills && profile.skills.length > 0 && (
            <div style={{ marginBottom: 20 }}>
              <div className="form-label" style={{ marginBottom: 8 }}>Skills</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {profile.skills.map((s) => (
                  <span key={s.id} className="skill-tag" style={{ fontSize: 11 }}>
                    {s.name}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Credentials */}
          {profile.credentials && profile.credentials.length > 0 && (
            <div style={{ marginBottom: 20 }}>
              <div className="form-label" style={{ marginBottom: 8 }}>Credentials</div>
              {profile.credentials.map((c) => (
                <div
                  key={c.id}
                  style={{
                    padding: "10px 12px",
                    background: "#F7F8FB",
                    borderRadius: 8,
                    marginBottom: 6,
                  }}
                >
                  <div style={{ fontSize: 13, fontWeight: 600, color: "#0F1117" }}>{c.title}</div>
                  {c.institution && (
                    <div style={{ fontSize: 12, color: "#8B90A0", marginTop: 2 }}>{c.institution}</div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Links */}
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {profile.linkedin_url && (
              <a href={profile.linkedin_url} target="_blank" rel="noopener noreferrer"
                style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, color: "#1D9E75", textDecoration: "none" }}>
                <ExternalLink size={12} /> LinkedIn
              </a>
            )}
            {profile.github_url && (
              <a href={profile.github_url} target="_blank" rel="noopener noreferrer"
                style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, color: "#1D9E75", textDecoration: "none" }}>
                <ExternalLink size={12} /> GitHub
              </a>
            )}
            {profile.portfolio_url && (
              <a href={profile.portfolio_url} target="_blank" rel="noopener noreferrer"
                style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, color: "#1D9E75", textDecoration: "none" }}>
                <ExternalLink size={12} /> Portfolio
              </a>
            )}
          </div>
        </div>
      )}
    </motion.div>
  );
}

// ─── Empty State ────────────────────────────────────────────────
function EmptyChat() {
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "#F7F8FB" }}>
      <div style={{ fontSize: 52, marginBottom: 16 }}>💬</div>
      <h3 style={{ fontSize: 18, fontWeight: 700, color: "#0F1117", marginBottom: 8 }}>Select a conversation</h3>
      <p style={{ fontSize: 14, color: "#8B90A0", maxWidth: 260, textAlign: "center", lineHeight: 1.6 }}>
        Choose a thread from the left to start messaging your matches.
      </p>
    </div>
  );
}

// ─── Main ───────────────────────────────────────────────────────
function MessagesContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [selected, setSelected] = useState<string | null>(searchParams.get("thread"));
  const [selectedOther, setSelectedOther] = useState<{ userId: string; name: string } | null>(null);
  const [showPeek, setShowPeek] = useState(false);

  useEffect(() => {
    const thread = searchParams.get("thread");
    if (thread) setSelected(thread);
  }, [searchParams]);

  function handleSelect(id: string) {
    setSelected(id);
    setShowPeek(false);
    router.replace(`/messages?thread=${id}`, { scroll: false });
    // Fetch other user info
    api.conversations().then((convs) => {
      const conv = convs.find((c) => c.id === id);
      if (conv) setSelectedOther({ userId: conv.other_user_id, name: conv.other_name });
    }).catch(() => {});
  }

  // Load other user info from thread on first load
  useEffect(() => {
    if (selected && !selectedOther) {
      api.conversations().then((convs) => {
        const conv = convs.find((c) => c.id === selected);
        if (conv) setSelectedOther({ userId: conv.other_user_id, name: conv.other_name });
      }).catch(() => {});
    }
  }, [selected, selectedOther]);

  return (
    <div style={{ height: "100vh", display: "flex" }}>
      <ThreadList selected={selected} onSelect={handleSelect} />

      {selected && selectedOther ? (
        <>
          <ChatPanel
            conversationId={selected}
            otherUserId={selectedOther.userId}
            otherName={selectedOther.name}
            onTogglePeek={() => setShowPeek((p) => !p)}
            showPeek={showPeek}
          />
          <AnimatePresence>
            {showPeek && (
              <ProfilePeek
                userId={selectedOther.userId}
                name={selectedOther.name}
                onClose={() => setShowPeek(false)}
              />
            )}
          </AnimatePresence>
        </>
      ) : (
        <EmptyChat />
      )}
    </div>
  );
}

export default function MessagesPage() {
  return (
    <Suspense>
      <MessagesContent />
    </Suspense>
  );
}
