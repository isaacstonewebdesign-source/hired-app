"use client";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { Candidate } from "@/lib/api";
import { Avatar } from "./CandidateCard";

interface Props {
  candidate: Candidate | null;
  conversationId?: string;
  onClose: () => void;
}

export default function MatchModal({ candidate, conversationId, onClose }: Props) {
  const router = useRouter();

  return (
    <AnimatePresence>
      {candidate && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "rgba(10, 14, 26, 0.85)",
            backdropFilter: "blur(8px)",
          }}
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.7, opacity: 0, y: 30 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.8, opacity: 0, y: 20 }}
            transition={{ type: "spring", stiffness: 300, damping: 24 }}
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "white",
              borderRadius: 28,
              padding: "48px 40px",
              textAlign: "center",
              width: 400,
              boxShadow: "0 40px 100px rgba(0,0,0,0.4)",
              position: "relative",
              overflow: "hidden",
            }}
          >
            {/* BG glow */}
            <div
              style={{
                position: "absolute",
                inset: 0,
                background:
                  "radial-gradient(ellipse at 50% 0%, rgba(29,158,117,0.1) 0%, transparent 70%)",
                pointerEvents: "none",
              }}
            />

            {/* Confetti dots */}
            {[...Array(6)].map((_, i) => (
              <motion.div
                key={i}
                initial={{ y: -20, opacity: 0, scale: 0 }}
                animate={{
                  y: [0, -40, 60],
                  opacity: [0, 1, 0],
                  scale: [0, 1, 0.5],
                }}
                transition={{ delay: i * 0.1, duration: 1.2, ease: "easeOut" }}
                style={{
                  position: "absolute",
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  background: ["#1D9E75", "#6366F1", "#F59E0B", "#EC4899", "#3B82F6", "#14B8A6"][i],
                  left: `${15 + i * 14}%`,
                  top: "10%",
                  pointerEvents: "none",
                }}
              />
            ))}

            {/* Avatars */}
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                gap: 0,
                marginBottom: 28,
                position: "relative",
              }}
            >
              {/* Pulse rings */}
              <motion.div
                animate={{ scale: [1, 1.3], opacity: [0.4, 0] }}
                transition={{ duration: 1.5, repeat: Infinity }}
                style={{
                  position: "absolute",
                  width: 80,
                  height: 80,
                  borderRadius: "50%",
                  border: "2px solid #1D9E75",
                  left: "50%",
                  transform: "translateX(-50%)",
                }}
              />

              <motion.div
                initial={{ x: -20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ delay: 0.2, type: "spring" }}
                style={{ zIndex: 2 }}
              >
                <Avatar
                  name={`${candidate.first_name} ${candidate.last_name}`}
                  url={candidate.avatar_url}
                  size={74}
                />
              </motion.div>

              {/* Heart */}
              <motion.div
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ delay: 0.4, type: "spring", stiffness: 400, damping: 18 }}
                style={{
                  width: 36,
                  height: 36,
                  background: "linear-gradient(135deg, #1D9E75, #23C48E)",
                  borderRadius: "50%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 18,
                  zIndex: 3,
                  margin: "0 -8px",
                  boxShadow: "0 4px 16px rgba(29,158,117,0.5)",
                  border: "3px solid white",
                }}
              >
                💚
              </motion.div>

              <motion.div
                initial={{ x: 20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ delay: 0.2, type: "spring" }}
                style={{ zIndex: 2 }}
              >
                <div
                  style={{
                    width: 74,
                    height: 74,
                    borderRadius: "50%",
                    background: "linear-gradient(135deg, #0A0E1A, #1A2744)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "white",
                    fontSize: 20,
                    fontWeight: 700,
                    border: "3px solid white",
                    boxShadow: "0 4px 16px rgba(0,0,0,0.12)",
                  }}
                >
                  🏢
                </div>
              </motion.div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
            >
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: "#1D9E75",
                  letterSpacing: "0.1em",
                  textTransform: "uppercase",
                  marginBottom: 8,
                }}
              >
                It&apos;s a match!
              </div>
              <h2
                style={{
                  fontSize: 26,
                  fontWeight: 700,
                  color: "#0F1117",
                  letterSpacing: "-0.3px",
                  marginBottom: 10,
                }}
              >
                You matched with {candidate.first_name}!
              </h2>
              <p style={{ fontSize: 14, color: "#8B90A0", lineHeight: 1.6, marginBottom: 32 }}>
                {candidate.first_name} is interested in hearing from you.
                Start a conversation before the moment passes.
              </p>

              <div style={{ display: "flex", gap: 10, flexDirection: "column" }}>
                <button
                  className="btn-primary"
                  style={{ width: "100%", fontSize: 15 }}
                  onClick={() => {
                    onClose();
                    if (conversationId) router.push(`/messages?thread=${conversationId}`);
                    else router.push("/messages");
                  }}
                >
                  💬 Send a message
                </button>
                <button
                  className="btn-secondary"
                  style={{ width: "100%", fontSize: 15 }}
                  onClick={onClose}
                >
                  Keep swiping
                </button>
              </div>
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
