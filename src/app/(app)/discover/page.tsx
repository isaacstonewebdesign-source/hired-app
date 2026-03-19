"use client";
import { useEffect, useState, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Heart, X, Star, RefreshCw, SlidersHorizontal, Zap } from "lucide-react";
import { api, Candidate, Match } from "@/lib/api";
import CandidateCard, { CandidateCardHandle } from "@/components/discover/CandidateCard";
import MatchModal from "@/components/discover/MatchModal";
import { useAuth } from "@/contexts/AuthContext";

export default function DiscoverPage() {
  const { user } = useAuth();
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [swiping, setSwiping] = useState(false);
  const [matchData, setMatchData] = useState<{ candidate: Candidate; match: Match } | null>(null);
  const [swipedCount, setSwipedCount] = useState(0);
  const topCardRef = useRef<CandidateCardHandle>(null);

  const loadCandidates = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.discover({ limit: 30 });
      setCandidates(res.results);
      setCurrentIndex(0);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCandidates();
  }, [loadCandidates]);

  const handleSwipe = useCallback(
    async (direction: "like" | "pass", userId: string) => {
      setSwiping(true);
      const candidate = candidates.find((c) => c.user_id === userId);
      setCurrentIndex((prev) => prev + 1);
      setSwipedCount((n) => n + 1);

      try {
        if (direction === "like") {
          const res = await api.swipe(userId, "like");
          if (res.is_match && candidate && res.match) {
            setTimeout(() => setMatchData({ candidate, match: res.match! }), 300);
          }
        } else {
          await api.swipe(userId, "pass");
        }
      } catch (e) {
        console.error(e);
      } finally {
        setSwiping(false);
      }
    },
    [candidates]
  );

  function triggerSwipe(direction: "like" | "pass") {
    if (swiping || !topCardRef.current) return;
    topCardRef.current.swipe(direction);
  }

  const visible = candidates.slice(currentIndex, currentIndex + 3);
  const remaining = candidates.length - currentIndex;
  const isEmployer = user?.role === "employer";

  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column", overflow: "hidden" }}>
      {/* Header */}
      <div
        style={{
          padding: "24px 40px 16px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderBottom: "1px solid #E8EAF0",
          background: "white",
        }}
      >
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: "#0F1117", letterSpacing: "-0.3px", margin: 0 }}>
            Discover{" "}
            <span style={{ color: "#1D9E75" }}>
              {isEmployer ? "Candidates" : "Companies"}
            </span>
          </h1>
          <p style={{ fontSize: 13, color: "#8B90A0", margin: "3px 0 0" }}>
            {remaining > 0
              ? `${remaining} profile${remaining !== 1 ? "s" : ""} to review`
              : "All caught up"}
          </p>
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "6px 12px",
              background: "#F7F8FB",
              borderRadius: 20,
              fontSize: 13,
              fontWeight: 500,
              color: "#5A5F72",
            }}
          >
            <Zap size={13} fill="#1D9E75" color="#1D9E75" />
            {swipedCount} reviewed today
          </div>
          <button
            onClick={loadCandidates}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "8px 14px",
              background: "white",
              border: "1.5px solid #E8EAF0",
              borderRadius: 10,
              fontSize: 13,
              fontWeight: 500,
              color: "#5A5F72",
              cursor: "pointer",
              fontFamily: "inherit",
            }}
          >
            <RefreshCw size={14} />
            Refresh
          </button>
          <button
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "8px 14px",
              background: "white",
              border: "1.5px solid #E8EAF0",
              borderRadius: 10,
              fontSize: 13,
              fontWeight: 500,
              color: "#5A5F72",
              cursor: "pointer",
              fontFamily: "inherit",
            }}
          >
            <SlidersHorizontal size={14} />
            Filter
          </button>
        </div>
      </div>

      {/* Main swipe area */}
      <div
        style={{
          flex: 1,
          display: "flex",
          gap: 40,
          padding: "32px 40px",
          overflow: "hidden",
        }}
      >
        {/* Swipe deck */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", flex: 1 }}>
          {loading ? (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", gap: 16 }}>
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                style={{ width: 36, height: 36, border: "3px solid #E8EAF0", borderTopColor: "#1D9E75", borderRadius: "50%" }}
              />
              <span style={{ fontSize: 14, color: "#8B90A0" }}>Finding candidates…</span>
            </div>
          ) : visible.length === 0 ? (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", textAlign: "center" }}>
              <div style={{ fontSize: 56, marginBottom: 20 }}>🎉</div>
              <h3 style={{ fontSize: 22, fontWeight: 700, color: "#0F1117", marginBottom: 10 }}>
                You&apos;re all caught up!
              </h3>
              <p style={{ fontSize: 15, color: "#8B90A0", marginBottom: 24, maxWidth: 300 }}>
                You&apos;ve reviewed all available candidates. Check back soon for new profiles.
              </p>
              <button className="btn-primary" onClick={loadCandidates}>
                <RefreshCw size={16} />
                Refresh candidates
              </button>
            </div>
          ) : (
            <>
              {/* Card stack */}
              <div style={{ position: "relative", width: 380, height: 480, marginBottom: 32 }}>
                <AnimatePresence>
                  {visible.map((candidate, idx) => (
                    <CandidateCard
                      key={candidate.user_id}
                      ref={idx === 0 ? topCardRef : null}
                      candidate={candidate}
                      isTop={idx === 0}
                      stackIndex={idx}
                      onSwipe={handleSwipe}
                    />
                  ))}
                </AnimatePresence>
              </div>

              {/* Action buttons */}
              <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => triggerSwipe("pass")}
                  disabled={swiping}
                  style={{
                    width: 64,
                    height: 64,
                    borderRadius: "50%",
                    border: "2px solid #E8EAF0",
                    background: "white",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                    boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
                    transition: "border-color 0.15s",
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.borderColor = "#EF4444")}
                  onMouseLeave={(e) => (e.currentTarget.style.borderColor = "#E8EAF0")}
                >
                  <X size={26} color="#EF4444" />
                </motion.button>

                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => triggerSwipe("like")}
                  disabled={swiping}
                  style={{
                    width: 80,
                    height: 80,
                    borderRadius: "50%",
                    border: "none",
                    background: "linear-gradient(135deg, #1D9E75, #23C48E)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                    boxShadow: "0 8px 28px rgba(29,158,117,0.45)",
                  }}
                >
                  <Heart size={30} color="white" fill="white" />
                </motion.button>

                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  style={{
                    width: 64,
                    height: 64,
                    borderRadius: "50%",
                    border: "2px solid #E8EAF0",
                    background: "white",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                    boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
                    transition: "border-color 0.15s",
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.borderColor = "#F59E0B")}
                  onMouseLeave={(e) => (e.currentTarget.style.borderColor = "#E8EAF0")}
                >
                  <Star size={22} color="#F59E0B" />
                </motion.button>
              </div>

              <p style={{ marginTop: 16, fontSize: 12, color: "#B0B5C5" }}>
                Drag or use buttons · ← Pass · → Like · ★ Super like
              </p>
            </>
          )}
        </div>

        {/* Right panel — top matches */}
        <RecentMatches />
      </div>

      {/* Match modal */}
      <MatchModal
        candidate={matchData?.candidate ?? null}
        conversationId={matchData?.match?.conversation_id}
        onClose={() => setMatchData(null)}
      />
    </div>
  );
}

function RecentMatches() {
  const [matches, setMatches] = useState<Match[]>([]);

  useEffect(() => {
    api.matches().then(setMatches).catch(() => {});
  }, []);

  if (matches.length === 0) return null;

  return (
    <div
      style={{
        width: 280,
        flexShrink: 0,
        display: "flex",
        flexDirection: "column",
        gap: 16,
      }}
    >
      <div>
        <h3 style={{ fontSize: 15, fontWeight: 700, color: "#0F1117", marginBottom: 4 }}>
          Recent Matches
        </h3>
        <p style={{ fontSize: 12, color: "#8B90A0" }}>{matches.length} mutual connections</p>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {matches.slice(0, 6).map((m) => {
          const name = m.first_name
            ? `${m.first_name} ${m.last_name}`
            : m.company_name ?? "Unknown";
          const initial = name[0]?.toUpperCase() ?? "?";
          return (
            <motion.div
              key={m.id}
              whileHover={{ x: 2 }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "12px 14px",
                background: "white",
                borderRadius: 12,
                border: "1px solid #E8EAF0",
                cursor: "pointer",
              }}
            >
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: "50%",
                  background: "linear-gradient(135deg, #1D9E75, #157a5a)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "white",
                  fontSize: 14,
                  fontWeight: 700,
                  flexShrink: 0,
                }}
              >
                {initial}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 14, fontWeight: 600, color: "#0F1117", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {name}
                </div>
                <div style={{ fontSize: 12, color: "#8B90A0", marginTop: 1 }}>
                  {new Date(m.matched_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                </div>
              </div>
              <div
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  background: "#1D9E75",
                  flexShrink: 0,
                }}
              />
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
