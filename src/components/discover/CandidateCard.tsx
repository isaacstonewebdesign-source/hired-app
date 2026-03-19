"use client";
import {
  motion,
  useMotionValue,
  useTransform,
  animate,
  PanInfo,
} from "framer-motion";
import { forwardRef, useImperativeHandle, useRef } from "react";
import { MapPin, Briefcase, Wifi } from "lucide-react";
import { Candidate } from "@/lib/api";

export interface CandidateCardHandle {
  swipe: (direction: "like" | "pass") => void;
}

interface Props {
  candidate: Candidate;
  isTop: boolean;
  stackIndex: number;
  onSwipe: (direction: "like" | "pass", userId: string) => void;
}

function Avatar({ name, url, size = 80 }: { name: string; url?: string; size?: number }) {
  if (url) {
    return (
      <img
        src={url}
        alt={name}
        style={{
          width: size,
          height: size,
          borderRadius: "50%",
          objectFit: "cover",
          border: "3px solid white",
          boxShadow: "0 4px 16px rgba(0,0,0,0.12)",
        }}
      />
    );
  }
  const initials = name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
  const colors = [
    ["#1D9E75", "#157a5a"],
    ["#6366F1", "#4F46E5"],
    ["#F59E0B", "#D97706"],
    ["#EC4899", "#DB2777"],
    ["#3B82F6", "#2563EB"],
  ];
  const pair = colors[name.charCodeAt(0) % colors.length];
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        background: `linear-gradient(135deg, ${pair[0]}, ${pair[1]})`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: "white",
        fontSize: size * 0.3,
        fontWeight: 700,
        border: "3px solid white",
        boxShadow: "0 4px 16px rgba(0,0,0,0.12)",
        flexShrink: 0,
      }}
    >
      {initials}
    </div>
  );
}

const CandidateCard = forwardRef<CandidateCardHandle, Props>(
  ({ candidate, isTop, stackIndex, onSwipe }, ref) => {
    const x = useMotionValue(0);
    const rotate = useTransform(x, [-250, 0, 250], [-18, 0, 18]);
    const likeOpacity = useTransform(x, [30, 130], [0, 1]);
    const nopeOpacity = useTransform(x, [-130, -30], [1, 0]);
    const cardScale = useTransform(x, [-150, 0, 150], [0.97, 1, 0.97]);
    const cardY = stackIndex * 10;
    const scale = 1 - stackIndex * 0.045;

    const flyOut = useRef(false);

    useImperativeHandle(ref, () => ({
      swipe: (direction) => {
        if (flyOut.current) return;
        flyOut.current = true;
        animate(x, direction === "like" ? 600 : -600, {
          duration: 0.35,
          ease: "easeOut",
          onComplete: () => onSwipe(direction, candidate.user_id),
        });
      },
    }));

    const handleDragEnd = (_: unknown, info: PanInfo) => {
      if (flyOut.current) return;
      const THRESHOLD = 100;
      if (info.offset.x > THRESHOLD) {
        flyOut.current = true;
        animate(x, 700, {
          duration: 0.3,
          ease: "easeOut",
          onComplete: () => onSwipe("like", candidate.user_id),
        });
      } else if (info.offset.x < -THRESHOLD) {
        flyOut.current = true;
        animate(x, -700, {
          duration: 0.3,
          ease: "easeOut",
          onComplete: () => onSwipe("pass", candidate.user_id),
        });
      } else {
        animate(x, 0, { type: "spring", stiffness: 300, damping: 25 });
      }
    };

    const fullName = `${candidate.first_name} ${candidate.last_name}`;

    return (
      <motion.div
        className="swipe-card"
        style={{
          x: isTop ? x : 0,
          rotate: isTop ? rotate : 0,
          scale: isTop ? cardScale : scale,
          y: cardY,
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          zIndex: 10 - stackIndex,
          originX: 0.5,
          originY: 1,
        }}
        drag={isTop ? "x" : false}
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.9}
        onDragEnd={handleDragEnd}
        animate={{ scale: isTop ? 1 : scale, y: cardY }}
        transition={{ type: "spring", stiffness: 260, damping: 28 }}
        whileTap={isTop ? { cursor: "grabbing" } : {}}
      >
        <div
          style={{
            width: 380,
            background: "white",
            borderRadius: 24,
            boxShadow: isTop
              ? "0 20px 60px rgba(0,0,0,0.16)"
              : "0 8px 24px rgba(0,0,0,0.08)",
            overflow: "hidden",
            pointerEvents: isTop ? "auto" : "none",
            cursor: isTop ? "grab" : "default",
          }}
        >
          {/* Card hero */}
          <div
            style={{
              height: 200,
              background: "linear-gradient(135deg, #0A0E1A 0%, #1A2744 100%)",
              position: "relative",
              display: "flex",
              alignItems: "flex-end",
              padding: "24px",
            }}
          >
            {/* Pattern */}
            <div
              style={{
                position: "absolute",
                inset: 0,
                backgroundImage:
                  "radial-gradient(circle at 20% 80%, rgba(29,158,117,0.2) 0%, transparent 50%), radial-gradient(circle at 80% 20%, rgba(99,102,241,0.15) 0%, transparent 50%)",
              }}
            />

            {/* Like / Nope overlays */}
            {isTop && (
              <>
                <motion.div
                  style={{ opacity: likeOpacity }}
                  className="swipe-badge swipe-badge-like"
                >
                  LIKE
                </motion.div>
                <motion.div
                  style={{ opacity: nopeOpacity }}
                  className="swipe-badge swipe-badge-nope"
                >
                  NOPE
                </motion.div>
              </>
            )}

            {/* Avatar + name */}
            <div style={{ display: "flex", alignItems: "flex-end", gap: 14, position: "relative", zIndex: 1 }}>
              <Avatar name={fullName} url={candidate.avatar_url} size={72} />
              <div>
                <div style={{ color: "white", fontSize: 22, fontWeight: 700, lineHeight: 1.2, letterSpacing: "-0.3px" }}>
                  {fullName}
                </div>
                {candidate.open_to_work && (
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 5,
                      marginTop: 6,
                      background: "rgba(29,158,117,0.2)",
                      border: "1px solid rgba(29,158,117,0.4)",
                      color: "#4ECDA4",
                      fontSize: 11,
                      fontWeight: 600,
                      padding: "3px 8px",
                      borderRadius: 20,
                    }}
                  >
                    <span
                      style={{
                        width: 6,
                        height: 6,
                        borderRadius: "50%",
                        background: "#1D9E75",
                        display: "inline-block",
                      }}
                    />
                    Open to work
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Card body */}
          <div style={{ padding: "20px 24px" }}>
            {candidate.headline && (
              <p
                style={{
                  fontSize: 15,
                  fontWeight: 500,
                  color: "#0F1117",
                  marginBottom: 12,
                  lineHeight: 1.4,
                }}
              >
                {candidate.headline}
              </p>
            )}

            <div style={{ display: "flex", gap: 16, marginBottom: 16 }}>
              {candidate.location && (
                <div style={{ display: "flex", alignItems: "center", gap: 5, color: "#8B90A0", fontSize: 13 }}>
                  <MapPin size={13} />
                  {candidate.location}
                </div>
              )}
              {candidate.years_of_experience !== undefined && (
                <div style={{ display: "flex", alignItems: "center", gap: 5, color: "#8B90A0", fontSize: 13 }}>
                  <Briefcase size={13} />
                  {candidate.years_of_experience}y exp
                </div>
              )}
              {candidate.remote_preference && (
                <div style={{ display: "flex", alignItems: "center", gap: 5, color: "#8B90A0", fontSize: 13 }}>
                  <Wifi size={13} />
                  {candidate.remote_preference}
                </div>
              )}
            </div>

            {/* Skills */}
            {candidate.skills && candidate.skills.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {candidate.skills.slice(0, 5).map((s) => (
                  <span key={s.id} className="skill-tag" style={{ fontSize: 12 }}>
                    {s.name}
                  </span>
                ))}
                {candidate.skills.length > 5 && (
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      padding: "4px 10px",
                      background: "#F1F3F8",
                      color: "#8B90A0",
                      borderRadius: 20,
                      fontSize: 12,
                    }}
                  >
                    +{candidate.skills.length - 5} more
                  </span>
                )}
              </div>
            )}

            {/* Salary */}
            {(candidate.min_salary || candidate.max_salary) && (
              <div
                style={{
                  marginTop: 14,
                  padding: "8px 12px",
                  background: "#F7F8FB",
                  borderRadius: 8,
                  fontSize: 13,
                  color: "#5A5F72",
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <span style={{ color: "#1D9E75", fontWeight: 600 }}>$</span>
                {candidate.min_salary && `$${(candidate.min_salary / 1000).toFixed(0)}k`}
                {candidate.min_salary && candidate.max_salary && " – "}
                {candidate.max_salary && `$${(candidate.max_salary / 1000).toFixed(0)}k`}
                {" "}
                <span style={{ color: "#B0B5C5" }}>expected</span>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    );
  }
);

CandidateCard.displayName = "CandidateCard";
export default CandidateCard;
export { Avatar };
