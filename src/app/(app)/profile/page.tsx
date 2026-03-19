"use client";
import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, ChevronRight, ChevronLeft, User, Briefcase, Code, Award, Eye, Plus, X, Search, MapPin } from "lucide-react";
import { api, EmployeeProfile, Skill, Credential } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { Avatar } from "@/components/discover/CandidateCard";

// ─── Types ──────────────────────────────────────────────────────
interface ProfileDraft {
  first_name: string;
  last_name: string;
  headline: string;
  bio: string;
  location: string;
  linkedin_url: string;
  github_url: string;
  portfolio_url: string;
  resume_url: string;
  years_of_experience: number;
  open_to_work: boolean;
  remote_preference: string;
  employment_types: string[];
  min_salary: number | "";
  max_salary: number | "";
  skills: Skill[];
  credentials: Credential[];
}

const EMPTY: ProfileDraft = {
  first_name: "", last_name: "", headline: "", bio: "", location: "",
  linkedin_url: "", github_url: "", portfolio_url: "", resume_url: "",
  years_of_experience: 0, open_to_work: true, remote_preference: "flexible",
  employment_types: [], min_salary: "", max_salary: "", skills: [], credentials: [],
};

const STEPS = [
  { label: "Basics", icon: User },
  { label: "Experience", icon: Briefcase },
  { label: "Skills", icon: Code },
  { label: "Credentials", icon: Award },
  { label: "Preview", icon: Eye },
];

// ─── Step 1: Basics ─────────────────────────────────────────────
function StepBasics({ draft, onChange }: { draft: ProfileDraft; onChange: (d: Partial<ProfileDraft>) => void }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div style={{ display: "flex", gap: 14 }}>
        <div style={{ flex: 1 }}>
          <label className="form-label">First name *</label>
          <input className="input-base" value={draft.first_name} onChange={(e) => onChange({ first_name: e.target.value })} placeholder="Jane" />
        </div>
        <div style={{ flex: 1 }}>
          <label className="form-label">Last name *</label>
          <input className="input-base" value={draft.last_name} onChange={(e) => onChange({ last_name: e.target.value })} placeholder="Smith" />
        </div>
      </div>
      <div>
        <label className="form-label">Headline</label>
        <input className="input-base" value={draft.headline} onChange={(e) => onChange({ headline: e.target.value })} placeholder="Senior React Engineer · Building beautiful UIs" />
        <p style={{ fontSize: 12, color: "#B0B5C5", marginTop: 5 }}>This appears on your candidate card. Make it count.</p>
      </div>
      <div>
        <label className="form-label">Location</label>
        <div style={{ position: "relative" }}>
          <MapPin size={14} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#B0B5C5" }} />
          <input className="input-base" value={draft.location} onChange={(e) => onChange({ location: e.target.value })} placeholder="San Francisco, CA" style={{ paddingLeft: 34 }} />
        </div>
      </div>
      <div>
        <label className="form-label">About you</label>
        <textarea className="input-base" value={draft.bio} onChange={(e) => onChange({ bio: e.target.value })} placeholder="Tell employers what makes you unique, what you're passionate about, and what kind of role you're looking for…" rows={4} />
      </div>
      <div>
        <label className="form-label">Links</label>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {[
            { key: "linkedin_url", placeholder: "LinkedIn URL" },
            { key: "github_url", placeholder: "GitHub URL" },
            { key: "portfolio_url", placeholder: "Portfolio / website URL" },
          ].map(({ key, placeholder }) => (
            <input key={key} className="input-base" value={(draft as unknown as Record<string, string>)[key]} onChange={(e) => onChange({ [key]: e.target.value })} placeholder={placeholder} />
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Step 2: Experience ─────────────────────────────────────────
function StepExperience({ draft, onChange }: { draft: ProfileDraft; onChange: (d: Partial<ProfileDraft>) => void }) {
  const TYPES = ["Full-time", "Part-time", "Contract", "Freelance", "Internship"];
  const REMOTE = ["remote", "hybrid", "onsite", "flexible"];

  function toggleType(t: string) {
    const next = draft.employment_types.includes(t)
      ? draft.employment_types.filter((x) => x !== t)
      : [...draft.employment_types, t];
    onChange({ employment_types: next });
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      <div>
        <label className="form-label">Years of experience</label>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <input
            type="range" min={0} max={20} step={1}
            value={draft.years_of_experience}
            onChange={(e) => onChange({ years_of_experience: parseInt(e.target.value) })}
            style={{ flex: 1, accentColor: "#1D9E75" }}
          />
          <div
            style={{
              width: 52,
              padding: "6px",
              background: "#EAF7F2",
              borderRadius: 8,
              textAlign: "center",
              fontWeight: 700,
              color: "#1D9E75",
              fontSize: 16,
            }}
          >
            {draft.years_of_experience}y
          </div>
        </div>
      </div>

      <div>
        <label className="form-label">Open to work</label>
        <div style={{ display: "flex", gap: 10 }}>
          {[true, false].map((v) => (
            <button key={String(v)} type="button"
              onClick={() => onChange({ open_to_work: v })}
              style={{
                flex: 1, padding: "10px", borderRadius: 10,
                border: `1.5px solid ${draft.open_to_work === v ? "#1D9E75" : "#E8EAF0"}`,
                background: draft.open_to_work === v ? "#EAF7F2" : "white",
                color: draft.open_to_work === v ? "#1D9E75" : "#5A5F72",
                fontWeight: 600, fontSize: 14, cursor: "pointer", fontFamily: "inherit",
              }}
            >
              {v ? "✅ Yes, actively looking" : "🔕 Not right now"}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="form-label">Employment type</label>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {TYPES.map((t) => {
            const on = draft.employment_types.includes(t);
            return (
              <button key={t} type="button" onClick={() => toggleType(t)}
                style={{
                  padding: "7px 14px", borderRadius: 20,
                  border: `1.5px solid ${on ? "#1D9E75" : "#E8EAF0"}`,
                  background: on ? "#EAF7F2" : "white",
                  color: on ? "#1D9E75" : "#5A5F72",
                  fontWeight: 500, fontSize: 13, cursor: "pointer", fontFamily: "inherit",
                }}
              >
                {on ? "✓ " : ""}{t}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label className="form-label">Work arrangement preference</label>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {REMOTE.map((r) => (
            <button key={r} type="button" onClick={() => onChange({ remote_preference: r })}
              style={{
                padding: "7px 14px", borderRadius: 20,
                border: `1.5px solid ${draft.remote_preference === r ? "#1D9E75" : "#E8EAF0"}`,
                background: draft.remote_preference === r ? "#EAF7F2" : "white",
                color: draft.remote_preference === r ? "#1D9E75" : "#5A5F72",
                fontWeight: 500, fontSize: 13, cursor: "pointer", fontFamily: "inherit",
                textTransform: "capitalize",
              }}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="form-label">Expected salary range (USD / year)</label>
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <div style={{ position: "relative", flex: 1 }}>
            <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#B0B5C5", fontSize: 15 }}>$</span>
            <input className="input-base" type="number" value={draft.min_salary} onChange={(e) => onChange({ min_salary: e.target.value ? parseInt(e.target.value) : "" })} placeholder="60,000" style={{ paddingLeft: 26 }} />
          </div>
          <span style={{ color: "#B0B5C5" }}>–</span>
          <div style={{ position: "relative", flex: 1 }}>
            <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#B0B5C5", fontSize: 15 }}>$</span>
            <input className="input-base" type="number" value={draft.max_salary} onChange={(e) => onChange({ max_salary: e.target.value ? parseInt(e.target.value) : "" })} placeholder="120,000" style={{ paddingLeft: 26 }} />
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Step 3: Skills ─────────────────────────────────────────────
function StepSkills({ draft, onChange }: { draft: ProfileDraft; onChange: (d: Partial<ProfileDraft>) => void }) {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<Skill[]>([]);

  useEffect(() => {
    if (!query.trim()) { setSuggestions([]); return; }
    const t = setTimeout(() => {
      api.skills(query).then((s) => setSuggestions(s.filter((x) => !draft.skills.find((sk) => sk.id === x.id)))).catch(() => {});
    }, 250);
    return () => clearTimeout(t);
  }, [query, draft.skills]);

  async function addSkill(s: Skill) {
    onChange({ skills: [...draft.skills, s] });
    setQuery("");
    setSuggestions([]);
  }

  async function addNew() {
    if (!query.trim()) return;
    try {
      const s = await api.createSkill(query.trim());
      addSkill(s);
    } catch { addSkill({ id: Date.now().toString(), name: query.trim() }); }
  }

  function removeSkill(id: string) {
    onChange({ skills: draft.skills.filter((s) => s.id !== id) });
  }

  const PROFICIENCY = ["beginner", "intermediate", "advanced", "expert"];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div>
        <label className="form-label">Add skills</label>
        <div style={{ position: "relative" }}>
          <Search size={14} style={{ position: "absolute", left: 12, top: 13, color: "#B0B5C5" }} />
          <input
            className="input-base"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (suggestions.length) addSkill(suggestions[0]); else addNew(); } }}
            placeholder="Search or type a skill (e.g. React, Python, SQL)…"
            style={{ paddingLeft: 34 }}
          />
          {(suggestions.length > 0 || query.trim()) && (
            <div style={{ position: "absolute", top: "calc(100% + 4px)", left: 0, right: 0, background: "white", border: "1.5px solid #E8EAF0", borderRadius: 10, zIndex: 100, overflow: "hidden", boxShadow: "0 8px 24px rgba(0,0,0,0.1)" }}>
              {suggestions.slice(0, 6).map((s) => (
                <button key={s.id} type="button" onClick={() => addSkill(s)}
                  style={{ width: "100%", padding: "10px 14px", background: "none", border: "none", cursor: "pointer", textAlign: "left", fontSize: 14, color: "#0F1117", fontFamily: "inherit", display: "flex", alignItems: "center", gap: 8, borderBottom: "1px solid #F1F3F8" }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = "#F7F8FB")}
                  onMouseLeave={(e) => (e.currentTarget.style.background = "none")}
                >
                  <Plus size={13} color="#1D9E75" />
                  {s.name}
                  {s.category && <span style={{ color: "#B0B5C5", fontSize: 12 }}>· {s.category}</span>}
                </button>
              ))}
              {query.trim() && !suggestions.find((s) => s.name.toLowerCase() === query.toLowerCase()) && (
                <button type="button" onClick={addNew}
                  style={{ width: "100%", padding: "10px 14px", background: "#EAF7F2", border: "none", cursor: "pointer", textAlign: "left", fontSize: 14, color: "#1D9E75", fontWeight: 600, fontFamily: "inherit", display: "flex", alignItems: "center", gap: 8 }}
                >
                  <Plus size={13} />
                  Add &ldquo;{query}&rdquo; as new skill
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {draft.skills.length > 0 && (
        <div>
          <div className="form-label">Your skills ({draft.skills.length})</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {draft.skills.map((s) => (
              <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 14px", background: "white", borderRadius: 10, border: "1.5px solid #E8EAF0" }}>
                <span style={{ flex: 1, fontSize: 14, fontWeight: 500, color: "#0F1117" }}>{s.name}</span>
                <select
                  value={s.proficiency_level ?? ""}
                  onChange={(e) => {
                    const updated = draft.skills.map((sk) => sk.id === s.id ? { ...sk, proficiency_level: e.target.value } : sk);
                    onChange({ skills: updated });
                  }}
                  style={{ fontSize: 12, color: "#5A5F72", border: "1px solid #E8EAF0", borderRadius: 6, padding: "4px 8px", background: "white", fontFamily: "inherit", cursor: "pointer" }}
                >
                  <option value="">Level</option>
                  {PROFICIENCY.map((p) => <option key={p} value={p} style={{ textTransform: "capitalize" }}>{p}</option>)}
                </select>
                <button type="button" onClick={() => removeSkill(s.id)}
                  style={{ background: "none", border: "none", cursor: "pointer", color: "#B0B5C5", display: "flex", padding: 2 }}
                  onMouseEnter={(e) => (e.currentTarget.style.color = "#EF4444")}
                  onMouseLeave={(e) => (e.currentTarget.style.color = "#B0B5C5")}
                >
                  <X size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {draft.skills.length === 0 && (
        <div style={{ padding: 24, textAlign: "center", background: "#F7F8FB", borderRadius: 12, border: "1.5px dashed #E8EAF0" }}>
          <div style={{ fontSize: 28, marginBottom: 8 }}>🛠️</div>
          <div style={{ fontSize: 14, color: "#8B90A0" }}>Search above to add your skills</div>
        </div>
      )}
    </div>
  );
}

// ─── Step 4: Credentials ─────────────────────────────────────────
function StepCredentials({ draft, onChange }: { draft: ProfileDraft; onChange: (d: Partial<ProfileDraft>) => void }) {
  const [form, setForm] = useState<Partial<Credential>>({ type: "degree" });
  const [adding, setAdding] = useState(false);
  const TYPES = ["degree", "certification", "bootcamp", "course", "award", "other"] as const;
  const ICONS: Record<string, string> = { degree: "🎓", certification: "📜", bootcamp: "💻", course: "📚", award: "🏆", other: "📎" };

  function addCredential() {
    if (!form.title) return;
    const cred: Credential = { id: Date.now().toString(), type: form.type ?? "other", title: form.title, institution: form.institution, issued_date: form.issued_date };
    onChange({ credentials: [...draft.credentials, cred] });
    setForm({ type: "degree" });
    setAdding(false);
  }

  function removeCredential(id: string) {
    onChange({ credentials: draft.credentials.filter((c) => c.id !== id) });
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {draft.credentials.map((c) => (
        <div key={c.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 16px", background: "white", borderRadius: 12, border: "1.5px solid #E8EAF0" }}>
          <span style={{ fontSize: 22 }}>{ICONS[c.type]}</span>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 14, fontWeight: 600, color: "#0F1117" }}>{c.title}</div>
            <div style={{ fontSize: 12, color: "#8B90A0", marginTop: 2 }}>
              {c.institution && `${c.institution} · `}
              <span style={{ textTransform: "capitalize" }}>{c.type}</span>
              {c.issued_date && ` · ${c.issued_date}`}
            </div>
          </div>
          <button type="button" onClick={() => removeCredential(c.id)}
            style={{ background: "none", border: "none", cursor: "pointer", color: "#B0B5C5", display: "flex" }}
            onMouseEnter={(e) => (e.currentTarget.style.color = "#EF4444")}
            onMouseLeave={(e) => (e.currentTarget.style.color = "#B0B5C5")}
          >
            <X size={15} />
          </button>
        </div>
      ))}

      {adding ? (
        <div style={{ padding: "20px", background: "#F7F8FB", borderRadius: 12, border: "1.5px solid #E8EAF0", display: "flex", flexDirection: "column", gap: 12 }}>
          <div>
            <label className="form-label">Type</label>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {TYPES.map((t) => (
                <button key={t} type="button" onClick={() => setForm((f) => ({ ...f, type: t }))}
                  style={{
                    padding: "6px 12px", borderRadius: 20, border: `1.5px solid ${form.type === t ? "#1D9E75" : "#E8EAF0"}`,
                    background: form.type === t ? "#EAF7F2" : "white", color: form.type === t ? "#1D9E75" : "#5A5F72",
                    fontWeight: 500, fontSize: 12, cursor: "pointer", fontFamily: "inherit", textTransform: "capitalize",
                  }}
                >
                  {ICONS[t]} {t}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="form-label">Title *</label>
            <input className="input-base" value={form.title ?? ""} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="e.g. Bachelor of Computer Science" />
          </div>
          <div style={{ display: "flex", gap: 12 }}>
            <div style={{ flex: 1 }}>
              <label className="form-label">Institution</label>
              <input className="input-base" value={form.institution ?? ""} onChange={(e) => setForm((f) => ({ ...f, institution: e.target.value }))} placeholder="University / Provider" />
            </div>
            <div style={{ flex: 1 }}>
              <label className="form-label">Year</label>
              <input className="input-base" type="number" value={form.issued_date ?? ""} onChange={(e) => setForm((f) => ({ ...f, issued_date: e.target.value }))} placeholder="2022" min="1980" max="2030" />
            </div>
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <button className="btn-primary" type="button" onClick={addCredential} style={{ flex: 1 }}>Add credential</button>
            <button className="btn-secondary" type="button" onClick={() => setAdding(false)} style={{ flex: 1 }}>Cancel</button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => setAdding(true)}
          style={{
            display: "flex", alignItems: "center", justifyContent: "center", gap: 8, padding: "14px",
            background: "white", border: "2px dashed #E8EAF0", borderRadius: 12, cursor: "pointer",
            fontSize: 14, fontWeight: 500, color: "#8B90A0", fontFamily: "inherit", transition: "all 0.15s",
          }}
          onMouseEnter={(e) => { e.currentTarget.style.borderColor = "#1D9E75"; e.currentTarget.style.color = "#1D9E75"; }}
          onMouseLeave={(e) => { e.currentTarget.style.borderColor = "#E8EAF0"; e.currentTarget.style.color = "#8B90A0"; }}
        >
          <Plus size={16} />
          Add credential
        </button>
      )}
    </div>
  );
}

// ─── Step 5: Preview ─────────────────────────────────────────────
function StepPreview({ draft }: { draft: ProfileDraft }) {
  const fullName = `${draft.first_name} ${draft.last_name}`.trim() || "Your Name";

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
      <div style={{ fontSize: 14, color: "#8B90A0", textAlign: "center" }}>
        This is how employers will see your profile card.
      </div>

      {/* Mock card */}
      <div
        style={{
          width: 360,
          background: "white",
          borderRadius: 24,
          boxShadow: "0 20px 60px rgba(0,0,0,0.15)",
          overflow: "hidden",
        }}
      >
        {/* Hero */}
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
          <div style={{ position: "absolute", inset: 0, backgroundImage: "radial-gradient(circle at 20% 80%, rgba(29,158,117,0.2) 0%, transparent 50%)" }} />
          <div style={{ display: "flex", alignItems: "flex-end", gap: 14, position: "relative", zIndex: 1 }}>
            <Avatar name={fullName} size={72} />
            <div>
              <div style={{ color: "white", fontSize: 22, fontWeight: 700, lineHeight: 1.2 }}>{fullName}</div>
              {draft.open_to_work && (
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5, marginTop: 6, background: "rgba(29,158,117,0.2)", border: "1px solid rgba(29,158,117,0.4)", color: "#4ECDA4", fontSize: 11, fontWeight: 600, padding: "3px 8px", borderRadius: 20 }}>
                  <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#1D9E75", display: "inline-block" }} />
                  Open to work
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Body */}
        <div style={{ padding: "20px 24px" }}>
          {draft.headline && <p style={{ fontSize: 15, fontWeight: 500, color: "#0F1117", marginBottom: 12 }}>{draft.headline}</p>}
          <div style={{ display: "flex", gap: 16, marginBottom: 14, flexWrap: "wrap" }}>
            {draft.location && <div style={{ display: "flex", alignItems: "center", gap: 5, color: "#8B90A0", fontSize: 13 }}><MapPin size={13} />{draft.location}</div>}
            {draft.years_of_experience > 0 && <div style={{ display: "flex", alignItems: "center", gap: 5, color: "#8B90A0", fontSize: 13 }}><Briefcase size={13} />{draft.years_of_experience}y exp</div>}
            {draft.remote_preference && <div style={{ color: "#8B90A0", fontSize: 13, textTransform: "capitalize" }}>· {draft.remote_preference}</div>}
          </div>
          {draft.skills.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 12 }}>
              {draft.skills.slice(0, 5).map((s) => <span key={s.id} className="skill-tag" style={{ fontSize: 12 }}>{s.name}</span>)}
              {draft.skills.length > 5 && <span style={{ display: "inline-flex", alignItems: "center", padding: "4px 10px", background: "#F1F3F8", color: "#8B90A0", borderRadius: 20, fontSize: 12 }}>+{draft.skills.length - 5}</span>}
            </div>
          )}
          {(draft.min_salary || draft.max_salary) && (
            <div style={{ padding: "8px 12px", background: "#F7F8FB", borderRadius: 8, fontSize: 13, color: "#5A5F72", display: "flex", gap: 6 }}>
              <span style={{ color: "#1D9E75", fontWeight: 600 }}>$</span>
              {draft.min_salary ? `$${(Number(draft.min_salary) / 1000).toFixed(0)}k` : ""}
              {draft.min_salary && draft.max_salary ? " – " : ""}
              {draft.max_salary ? `$${(Number(draft.max_salary) / 1000).toFixed(0)}k` : ""}
              <span style={{ color: "#B0B5C5" }}>expected</span>
            </div>
          )}
        </div>
      </div>

      <p style={{ fontSize: 13, color: "#8B90A0", textAlign: "center", maxWidth: 320 }}>
        ✅ Your profile looks great! Hit &ldquo;Save profile&rdquo; to go live and start getting discovered.
      </p>
    </div>
  );
}

// ─── Main Profile Page ───────────────────────────────────────────
export default function ProfilePage() {
  const { user } = useAuth();
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<ProfileDraft>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [profileId, setProfileId] = useState<string | null>(null);

  // Load existing profile
  useEffect(() => {
    api.employeeProfile()
      .then((p) => {
        setProfileId(p.id);
        setDraft({
          first_name: p.first_name ?? "",
          last_name: p.last_name ?? "",
          headline: p.headline ?? "",
          bio: p.bio ?? "",
          location: p.location ?? "",
          linkedin_url: p.linkedin_url ?? "",
          github_url: p.github_url ?? "",
          portfolio_url: p.portfolio_url ?? "",
          resume_url: p.resume_url ?? "",
          years_of_experience: p.years_of_experience ?? 0,
          open_to_work: p.open_to_work ?? true,
          remote_preference: "flexible",
          employment_types: [],
          min_salary: "",
          max_salary: "",
          skills: p.skills ?? [],
          credentials: p.credentials ?? [],
        });
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const update = useCallback((d: Partial<ProfileDraft>) => {
    setDraft((prev) => ({ ...prev, ...d }));
  }, []);

  async function save() {
    setSaving(true);
    try {
      const profileData = {
        first_name: draft.first_name,
        last_name: draft.last_name,
        headline: draft.headline || undefined,
        bio: draft.bio || undefined,
        location: draft.location || undefined,
        linkedin_url: draft.linkedin_url || undefined,
        github_url: draft.github_url || undefined,
        portfolio_url: draft.portfolio_url || undefined,
        years_of_experience: draft.years_of_experience,
        open_to_work: draft.open_to_work,
      };

      let profile: EmployeeProfile;
      if (profileId) {
        profile = await api.updateEmployeeProfile(profileData);
      } else {
        profile = await api.createEmployeeProfile(profileData);
        setProfileId(profile.id);
      }

      // Sync skills
      for (const skill of draft.skills) {
        await api.addEmployeeSkill(skill.id, skill.proficiency_level).catch(() => {});
      }

      // Sync credentials
      for (const cred of draft.credentials) {
        if (cred.id.startsWith(Date.now().toString().slice(0, 8))) continue;
        await api.addCredential(cred).catch(() => {});
      }

      // Save job preferences
      if (draft.remote_preference || draft.employment_types.length > 0 || draft.min_salary || draft.max_salary) {
        await api.updatePreferences({
          remote_preference: draft.remote_preference as "remote" | "hybrid" | "onsite" | "flexible",
          employment_types: draft.employment_types,
          min_salary: draft.min_salary ? Number(draft.min_salary) : undefined,
          max_salary: draft.max_salary ? Number(draft.max_salary) : undefined,
        }).catch(() => {});
      }

      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  }

  const canNext = () => {
    if (step === 0) return draft.first_name.trim() && draft.last_name.trim();
    return true;
  };

  if (loading) {
    return (
      <div style={{ height: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          style={{ width: 32, height: 32, border: "3px solid #E8EAF0", borderTopColor: "#1D9E75", borderRadius: "50%" }}
        />
      </div>
    );
  }

  const stepComponents = [
    <StepBasics key="basics" draft={draft} onChange={update} />,
    <StepExperience key="exp" draft={draft} onChange={update} />,
    <StepSkills key="skills" draft={draft} onChange={update} />,
    <StepCredentials key="creds" draft={draft} onChange={update} />,
    <StepPreview key="preview" draft={draft} />,
  ];

  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column", overflow: "hidden" }}>
      {/* Header */}
      <div style={{ padding: "20px 40px", background: "white", borderBottom: "1px solid #E8EAF0", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: "#0F1117", margin: 0, letterSpacing: "-0.3px" }}>Profile Builder</h1>
          <p style={{ fontSize: 13, color: "#8B90A0", margin: "3px 0 0" }}>
            Step {step + 1} of {STEPS.length} · {STEPS[step].label}
          </p>
        </div>
        <AnimatePresence>
          {saved && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              style={{
                display: "flex", alignItems: "center", gap: 8, padding: "8px 16px",
                background: "#EAF7F2", borderRadius: 8, color: "#1D9E75", fontSize: 13, fontWeight: 600,
              }}
            >
              <Check size={14} />
              Profile saved!
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>
        {/* Step nav */}
        <div
          style={{
            width: 240,
            flexShrink: 0,
            background: "white",
            borderRight: "1px solid #E8EAF0",
            padding: "28px 20px",
            display: "flex",
            flexDirection: "column",
            gap: 4,
          }}
        >
          {STEPS.map((s, i) => {
            const done = i < step;
            const active = i === step;
            const Icon = s.icon;
            return (
              <button
                key={s.label}
                type="button"
                onClick={() => { if (i <= step || done) setStep(i); }}
                style={{
                  display: "flex", alignItems: "center", gap: 12,
                  padding: "11px 14px", borderRadius: 10, border: "none",
                  background: active ? "#EAF7F2" : "transparent",
                  color: done ? "#1D9E75" : active ? "#1D9E75" : "#8B90A0",
                  fontWeight: active ? 600 : 500, fontSize: 14,
                  cursor: i <= step ? "pointer" : "default",
                  fontFamily: "inherit", textAlign: "left", transition: "all 0.15s",
                }}
              >
                <div
                  style={{
                    width: 28, height: 28, borderRadius: "50%",
                    background: done ? "#1D9E75" : active ? "#EAF7F2" : "#F1F3F8",
                    border: `2px solid ${done || active ? "#1D9E75" : "#E8EAF0"}`,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  {done ? <Check size={13} color="white" /> : <Icon size={13} color={active ? "#1D9E75" : "#B0B5C5"} />}
                </div>
                {s.label}
                {i === STEPS.length - 1 && <Eye size={12} style={{ marginLeft: "auto", color: "#B0B5C5" }} />}
              </button>
            );
          })}

          {/* Progress bar */}
          <div style={{ marginTop: "auto" }}>
            <div style={{ height: 4, background: "#F1F3F8", borderRadius: 2, overflow: "hidden", marginBottom: 8 }}>
              <motion.div
                animate={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
                style={{ height: "100%", background: "#1D9E75", borderRadius: 2 }}
                transition={{ type: "spring", stiffness: 200, damping: 20 }}
              />
            </div>
            <div style={{ fontSize: 11, color: "#B0B5C5", textAlign: "center" }}>
              {Math.round(((step + 1) / STEPS.length) * 100)}% complete
            </div>
          </div>
        </div>

        {/* Form content */}
        <div style={{ flex: 1, overflow: "auto", padding: "32px 40px" }}>
          <div style={{ maxWidth: 560 }}>
            <AnimatePresence mode="wait">
              <motion.div
                key={step}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.2 }}
              >
                {stepComponents[step]}
              </motion.div>
            </AnimatePresence>

            {/* Nav buttons */}
            <div style={{ display: "flex", gap: 10, marginTop: 32, paddingTop: 24, borderTop: "1px solid #E8EAF0" }}>
              {step > 0 && (
                <button className="btn-secondary" onClick={() => setStep(step - 1)} style={{ gap: 6 }}>
                  <ChevronLeft size={16} /> Back
                </button>
              )}
              <div style={{ flex: 1 }} />
              {step < STEPS.length - 1 ? (
                <button className="btn-primary" onClick={() => setStep(step + 1)} disabled={!canNext()}>
                  Next <ChevronRight size={16} />
                </button>
              ) : (
                <button className="btn-primary" onClick={save} disabled={saving} style={{ minWidth: 140 }}>
                  {saving ? "Saving…" : "✓ Save profile"}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
