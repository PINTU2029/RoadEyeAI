import { useState, useEffect } from "react";
import { useAuth } from "../modules/auth/AuthContext";
import { trustApi } from "../services/apiClient";
import { motion } from "framer-motion";
import { ShieldCheck, Award, TrendingUp, Activity, Grid, Save, X, Star, Zap, ChevronRight } from "lucide-react";

const badges = [
  { id: "first_report", name: "First Report", icon: "🏆", color: "from-yellow-400 to-orange-500", unlocked: true },
  { id: "traffic_guardian", name: "Traffic Guardian", icon: "🚦", color: "from-red-500 to-pink-500", unlocked: false },
  { id: "community_hero", name: "Community Hero", icon: "🌟", color: "from-cyan-400 to-blue-500", unlocked: true },
  { id: "top_contributor", name: "Top Contributor", icon: "📈", color: "from-emerald-400 to-teal-500", unlocked: false },
];

function getGradient(colorClass) {
  if (colorClass.includes("cyan") && colorClass.includes("blue")) {
    return "linear-gradient(135deg, #22d3ee, #3b82f6)";
  }
  if (colorClass.includes("emerald") && colorClass.includes("green")) {
    return "linear-gradient(135deg, #34d399, #10b981)";
  }
  if (colorClass.includes("purple") && colorClass.includes("pink")) {
    return "linear-gradient(135deg, #c084fc, #ec4899)";
  }
  if (colorClass.includes("yellow") && colorClass.includes("orange")) {
    return "linear-gradient(135deg, #fbbf24, #f97316)";
  }
  if (colorClass.includes("red") && colorClass.includes("pink")) {
    return "linear-gradient(135deg, #ef4444, #ec4899)";
  }
  if (colorClass.includes("emerald") && colorClass.includes("teal")) {
    return "linear-gradient(135deg, #34d399, #14b8a6)";
  }
  return "linear-gradient(135deg, #94a3b8, #64748b)";
}

export function ProfilePage() {
  const { profile, logout, accessToken } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(profile?.name || "Current User");
  const [email, setEmail] = useState(profile?.email || "user@roadeye.ai");
  const [activeTab, setActiveTab] = useState("stats");
  const [trustScore, setTrustScore] = useState(94.2);

  useEffect(() => {
    if (accessToken) {
      trustApi
        .getMyTrust(accessToken)
        .then((data) => {
          if (data?.data?.score) {
            setTrustScore(data.data.score);
          }
        })
        .catch(() => {
          // fallback to default
        });
    }
  }, [accessToken]);

  const points = 1280;
  const level = 6;
  const xpProgress = (points % 200) / 200 * 100;

  const handleLogout = () => {
    logout({ redirectTo: "/landing" });
  };

  const handleSave = () => {
    setIsEditing(false);
  };

  return (
    <div style={{ width: "100%", display: "flex", flexDirection: "column" }}>
      {/* Gamification Stats Header Card */}
      <div className="card" style={{
        padding: "1.75rem",
        marginBottom: "2rem",
        position: "relative",
        overflow: "hidden",
        display: "flex",
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "1.5rem",
        boxShadow: "var(--shadow-soft)",
      }}>
        {/* Background Glow */}
        <div style={{
          position: "absolute",
          inset: 0,
          background: "radial-gradient(circle at left, rgba(6, 182, 212, 0.08), transparent 70%)",
          pointerEvents: "none",
        }} />
        
        <div style={{ position: "relative", zIndex: 1, display: "flex", flexWrap: "wrap", alignItems: "center", gap: "1.5rem" }}>
          {/* Avatar Container with Pulse Animation */}
          <div style={{ position: "relative", cursor: "pointer" }}>
            <motion.div
              animate={{ scale: [1, 1.05, 1] }}
              transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
              style={{
                position: "absolute",
                inset: -4,
                background: "linear-gradient(135deg, #0ea5e9, #22d3ee)",
                borderRadius: "50%",
                filter: "blur(4px)",
                opacity: 0.75,
              }}
            />
            <div style={{
              position: "relative",
              width: 80,
              height: 80,
              borderRadius: "50%",
              background: "var(--bg-card)",
              border: "2px solid var(--primary)",
              display: "grid",
              placeItems: "center",
              color: "var(--text-main)",
              fontWeight: 900,
              fontSize: "1.75rem",
              fontFamily: "var(--font-display)",
            }}>
              {name ? name.charAt(0).toUpperCase() : "U"}
            </div>
            <div style={{
              position: "absolute",
              bottom: -4,
              right: -4,
              background: "linear-gradient(135deg, #a855f7, #ec4899)",
              color: "white",
              fontSize: "0.7rem",
              fontWeight: 800,
              padding: "0.2rem 0.5rem",
              borderRadius: "999px",
              border: "2px solid var(--bg-card)",
              fontFamily: "var(--font-display)",
            }}>
              LVL {level}
            </div>
          </div>
          
          <div>
            <h1 className="display-font" style={{ margin: 0, fontSize: "1.75rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
              {name} <span style={{ color: "var(--primary)", fontSize: "1.2rem", fontWeight: 500 }}>#492</span>
            </h1>
            <p style={{ color: "var(--text-muted)", margin: "0.25rem 0 0", display: "flex", alignItems: "center", gap: "0.4rem", fontSize: "0.9rem", fontWeight: 500 }}>
              Elite Road Sentinel{" "}
              <Star size={16} style={{ color: "var(--warning)", fill: "var(--warning)" }} />
            </p>
          </div>
        </div>

        {/* XP Progress Bar Panel */}
        <div style={{
          position: "relative",
          zIndex: 1,
          flex: "1 1 300px",
          maxWidth: "400px",
          background: "var(--bg-accent)",
          padding: "1rem",
          borderRadius: "14px",
          border: "1px solid rgba(148, 163, 184, 0.15)",
        }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: "0.5rem" }}>
            <div style={{ fontSize: "0.85rem", fontWeight: 700, color: "var(--primary)", display: "flex", alignItems: "center", gap: "0.25rem" }}>
              <Zap size={15} /> {points} XP
            </div>
            <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", fontFamily: "monospace" }}>
              Next Rank: {(level + 1) * 200} XP
            </div>
          </div>
          <div style={{
            height: 10,
            width: "100%",
            background: "var(--bg-card)",
            borderRadius: "999px",
            overflow: "hidden",
            border: "1px solid rgba(148, 163, 184, 0.2)",
            position: "relative",
          }}>
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${xpProgress}%` }}
              transition={{ duration: 1, delay: 0.2 }}
              style={{
                height: "100%",
                background: "linear-gradient(90deg, #22d3ee, #0ea5e9)",
                position: "relative",
              }}
            />
          </div>
        </div>
      </div>

      {/* Columns Layout */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: "2rem" }}>
        
        {/* Left Side: Profile Details */}
        <div style={{ flex: "1 1 300px", maxWidth: "100%" }} className="stack">
          {isEditing ? (
            <div className="card stack" style={{ padding: "1.5rem", gap: "1.25rem" }}>
              <h3 className="display-font" style={{ margin: 0, fontSize: "1.25rem" }}>Edit Profile</h3>
              <div className="stack" style={{ gap: "1rem" }}>
                <div>
                  <label style={{ fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", color: "var(--text-muted)", display: "block", marginBottom: "0.35rem" }}>Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    style={{ width: "100%" }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", color: "var(--text-muted)", display: "block", marginBottom: "0.35rem" }}>Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    style={{ width: "100%" }}
                  />
                </div>
                <div style={{ display: "flex", gap: "0.5rem", paddingTop: "0.5rem" }}>
                  <button
                    className="btn-primary"
                    onClick={handleSave}
                    style={{
                      flex: 1,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "0.4rem",
                      fontSize: "0.85rem",
                      padding: "0.7rem",
                    }}
                  >
                    <Save size={16} /> Save
                  </button>
                  <button
                    className="btn-secondary"
                    onClick={() => setIsEditing(false)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      padding: "0.7rem 1rem",
                    }}
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="card stack" style={{ padding: "1.5rem", gap: "1.25rem" }}>
              <div>
                <h3 className="display-font" style={{ margin: 0, fontSize: "1.25rem" }}>{name}</h3>
                <p style={{ color: "var(--text-muted)", margin: "0.25rem 0 0", fontSize: "0.85rem" }}>{email}</p>
              </div>

              {/* Trust Score Card */}
              <div style={{
                position: "relative",
                padding: "1.25rem",
                borderRadius: "16px",
                background: "rgba(34, 197, 94, 0.08)",
                border: "1px solid rgba(34, 197, 94, 0.25)",
                overflow: "hidden",
              }}>
                <div style={{
                  position: "absolute",
                  top: 8,
                  right: 8,
                  opacity: 0.08,
                  color: "var(--success)",
                }}>
                  <ShieldCheck size={56} />
                </div>
                <div style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.4rem",
                  color: "var(--success)",
                  fontWeight: 700,
                  fontSize: "0.75rem",
                  letterSpacing: "0.08em",
                }}>
                  <ShieldCheck size={16} /> TRUST SCORE
                </div>
                <div style={{ fontSize: "2.25rem", fontWeight: 900, marginTop: "0.25rem" }}>
                  {trustScore}
                </div>
                <p style={{ margin: "0.25rem 0 0", fontSize: "0.75rem", color: "var(--success)", fontWeight: 500 }}>
                  Top 5% of city contributors
                </p>
              </div>

              {/* Action buttons */}
              <div className="stack" style={{ gap: "0.75rem" }}>
                <button
                  onClick={() => setIsEditing(true)}
                  className="btn-secondary"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    width: "100%",
                    fontSize: "0.85rem",
                    padding: "0.75rem 1rem",
                    borderRadius: "12px",
                    fontWeight: 600,
                  }}
                >
                  Edit Profile
                  <ChevronRight size={16} />
                </button>
                <button
                  className="btn-secondary"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    width: "100%",
                    fontSize: "0.85rem",
                    padding: "0.75rem 1rem",
                    borderRadius: "12px",
                    fontWeight: 600,
                  }}
                >
                  Notification Settings
                  <ChevronRight size={16} />
                </button>
                <button
                  onClick={handleLogout}
                  className="btn-secondary"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "100%",
                    fontSize: "0.85rem",
                    padding: "0.75rem 1rem",
                    borderRadius: "12px",
                    fontWeight: 600,
                    color: "var(--danger)",
                    borderColor: "rgba(239, 68, 68, 0.3)",
                    background: "rgba(239, 68, 68, 0.04)",
                    marginTop: "0.5rem",
                  }}
                >
                  Disconnect Session
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Side: Dashboard */}
        <div style={{ flex: "2 2 600px", minWidth: "300px" }} className="stack">
          {/* Tab Switcher */}
          <div style={{ display: "flex", gap: "1.5rem", borderBottom: "1px solid rgba(148, 163, 184, 0.2)", marginBottom: "0.5rem" }}>
            <button
              onClick={() => setActiveTab("stats")}
              style={{
                paddingBottom: "0.75rem",
                borderBottom: activeTab === "stats" ? "2.5px solid var(--primary)" : "2.5px solid transparent",
                background: "transparent",
                color: activeTab === "stats" ? "var(--primary)" : "var(--text-muted)",
                fontWeight: 700,
                fontSize: "1rem",
                cursor: "pointer",
                transition: "all 0.2s",
                outline: "none",
              }}
            >
              Overview Stats
            </button>
            <button
              onClick={() => setActiveTab("achievements")}
              style={{
                paddingBottom: "0.75rem",
                borderBottom: activeTab === "achievements" ? "2.5px solid var(--primary)" : "2.5px solid transparent",
                background: "transparent",
                color: activeTab === "achievements" ? "var(--primary)" : "var(--text-muted)",
                fontWeight: 700,
                fontSize: "1rem",
                cursor: "pointer",
                transition: "all 0.2s",
                outline: "none",
              }}
            >
              Badges & Achievements
            </button>
          </div>

          {activeTab === "stats" ? (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="stack"
              style={{ gap: "1.5rem" }}
            >
              <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: "1rem" }}>
                {[
                  { label: "Total Reports", value: 42, icon: <Activity size={22} color="var(--primary)" /> },
                  { label: "Rank Status", value: "Gold", icon: <Award size={22} color="var(--warning)" />, glow: "rgba(245, 158, 11, 0.04)", borderGlow: "rgba(245, 158, 11, 0.15)" },
                  { label: "Sectors Monitored", value: 3, icon: <Grid size={22} color="#a855f7" /> },
                  { label: "Accuracy", value: "98%", icon: <TrendingUp size={22} color="var(--success)" /> },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="card"
                    style={{
                      padding: "1.25rem",
                      background: stat.glow || "var(--bg-card)",
                      borderColor: stat.borderGlow || "rgba(148, 163, 184, 0.2)",
                      display: "flex",
                      flexDirection: "column",
                      gap: "0.5rem",
                    }}
                  >
                    {stat.icon}
                    <div>
                      <p style={{ fontSize: "0.65rem", margin: 0, color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.05em" }}>
                        {stat.label}
                      </p>
                      <p style={{ margin: "0.15rem 0 0", fontSize: "1.5rem", fontWeight: 900 }}>
                        {stat.value}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* City Leaderboard snippet */}
              <div className="card" style={{ padding: 0, overflow: "hidden", display: "flex", flexDirection: "column" }}>
                <div style={{
                  padding: "1rem 1.5rem",
                  borderBottom: "1px solid rgba(148, 163, 184, 0.2)",
                  background: "rgba(148, 163, 184, 0.04)",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}>
                  <h3 className="display-font" style={{ margin: 0, fontSize: "1.05rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <Award size={18} style={{ color: "var(--primary)" }} /> City Leaderboard
                  </h3>
                  <span style={{
                    fontSize: "0.7rem",
                    fontWeight: 800,
                    color: "var(--primary)",
                    background: "var(--primary-glow)",
                    padding: "0.2rem 0.5rem",
                    borderRadius: "6px",
                  }}>
                    Top 10%
                  </span>
                </div>
                
                <div style={{ display: "flex", flexDirection: "column" }}>
                  {/* Leaderboard Row 1 */}
                  <div style={{
                    padding: "1rem 1.5rem",
                    display: "flex",
                    alignItems: "center",
                    gap: "1rem",
                    borderBottom: "1px solid rgba(148, 163, 184, 0.1)",
                  }}>
                    <div style={{ width: 24, fontWeight: 900, color: "var(--text-muted)", fontSize: "0.95rem" }}>1</div>
                    <div style={{
                      width: 36,
                      height: 36,
                      borderRadius: "50%",
                      background: "linear-gradient(135deg, #a855f7, #ec4899)",
                      border: "2px solid var(--bg-card)",
                    }} />
                    <div style={{ flex: 1, fontWeight: 700 }}>Sarah J.</div>
                    <div style={{ fontFamily: "monospace", fontWeight: 700, color: "var(--primary)" }}>4,200 XP</div>
                  </div>

                  {/* Leaderboard Row 2 (Current User Highlighted) */}
                  <div style={{
                    padding: "1rem 1.5rem",
                    display: "flex",
                    alignItems: "center",
                    gap: "1rem",
                    background: "var(--primary-glow)",
                    borderLeft: "4px solid var(--primary)",
                    borderBottom: "1px solid rgba(148, 163, 184, 0.1)",
                  }}>
                    <div style={{ width: 20, fontWeight: 900, color: "var(--primary)", fontSize: "0.95rem" }}>2</div>
                    <div style={{
                      width: 36,
                      height: 36,
                      borderRadius: "50%",
                      background: "linear-gradient(135deg, #22d3ee, #3b82f6)",
                      color: "white",
                      fontWeight: 700,
                      display: "grid",
                      placeItems: "center",
                      fontSize: "0.9rem",
                      fontFamily: "var(--font-display)",
                    }}>
                      {name.charAt(0).toUpperCase()}
                    </div>
                    <div style={{ flex: 1, fontWeight: 800 }}>You</div>
                    <div style={{ fontFamily: "monospace", fontWeight: 800, color: "var(--primary)" }}>{points} XP</div>
                  </div>

                  {/* Leaderboard Row 3 */}
                  <div style={{
                    padding: "1rem 1.5rem",
                    display: "flex",
                    alignItems: "center",
                    gap: "1rem",
                  }}>
                    <div style={{ width: 24, fontWeight: 900, color: "var(--text-muted)", fontSize: "0.95rem" }}>3</div>
                    <div style={{
                      width: 36,
                      height: 36,
                      borderRadius: "50%",
                      background: "linear-gradient(135deg, #10b981, #14b8a6)",
                      border: "2px solid var(--bg-card)",
                    }} />
                    <div style={{ flex: 1, fontWeight: 700 }}>Mike T.</div>
                    <div style={{ fontFamily: "monospace", fontWeight: 700, color: "var(--primary)" }}>1,150 XP</div>
                  </div>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="grid"
              style={{ gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: "1rem" }}
            >
              {badges.map((badge) => (
                <div
                  key={badge.id}
                  className="card"
                  style={{
                    textAlign: "center",
                    padding: "1.5rem",
                    opacity: badge.unlocked ? 1 : 0.65,
                    background: badge.unlocked ? "var(--bg-card)" : "rgba(148, 163, 184, 0.05)",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: "0.75rem",
                    boxShadow: badge.unlocked ? "var(--shadow-soft)" : "none",
                    transition: "transform 0.2s, box-shadow 0.2s",
                  }}
                >
                  <div style={{
                    width: 60,
                    height: 60,
                    borderRadius: "50%",
                    background: badge.unlocked
                      ? getGradient(badge.color)
                      : "var(--bg-accent)",
                    display: "grid",
                    placeItems: "center",
                    fontSize: "1.75rem",
                    boxShadow: badge.unlocked ? "inset 0 2px 4px rgba(255,255,255,0.2), var(--shadow-glow)" : "none",
                  }}>
                    {badge.icon}
                  </div>
                  <h4 style={{ margin: 0, fontSize: "0.9rem", fontWeight: 700 }}>{badge.name}</h4>
                  <span style={{
                    fontSize: "0.65rem",
                    fontWeight: 800,
                    textTransform: "uppercase",
                    letterSpacing: "0.08em",
                    color: badge.unlocked ? "var(--primary)" : "var(--text-muted)",
                    background: badge.unlocked ? "var(--primary-glow)" : "var(--bg-accent)",
                    padding: "0.15rem 0.5rem",
                    borderRadius: "999px",
                  }}>
                    {badge.unlocked ? "Unlocked" : "Locked"}
                  </span>
                </div>
              ))}
            </motion.div>
          )}
        </div>

      </div>
    </div>
  );
}
