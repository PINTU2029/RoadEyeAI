import { motion } from "framer-motion";
import { AlertTriangle, Activity } from "lucide-react";

const maintenanceMessage =
  import.meta.env.VITE_MAINTENANCE_MESSAGE ||
  "We are refreshing live systems to keep predictive services accurate.";
const maintenanceEta = import.meta.env.VITE_MAINTENANCE_ETA || "Fuck you who ever uploading shit unrelated images";
const maintenanceStatusUrl = import.meta.env.VITE_MAINTENANCE_STATUS_URL || "";

export function MaintenancePage() {
  return (
    <div
      style={{
        minHeight: "100vh",
        padding: "2.5rem",
        display: "grid",
        placeItems: "center",
        background:
          "radial-gradient(circle at top, rgba(14, 165, 233, 0.18), transparent 45%), linear-gradient(135deg, rgba(15, 23, 42, 0.08), rgba(148, 163, 184, 0.12))",
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="card"
        style={{
          width: "min(720px, 100%)",
          textAlign: "center",
          background: "var(--bg-card)",
          borderColor: "rgba(14, 165, 233, 0.35)",
          boxShadow: "0 20px 60px rgba(15, 23, 42, 0.15)",
        }}
      >
        <div
          style={{
            width: 64,
            height: 64,
            margin: "0 auto 1rem",
            borderRadius: 20,
            background: "linear-gradient(135deg, #0ea5e9, #22d3ee)",
            color: "white",
            display: "grid",
            placeItems: "center",
          }}
        >
          <AlertTriangle size={28} />
        </div>
        <h1 className="display-font" style={{ fontSize: "2.1rem", margin: 0 }}>
          RoadEye is in maintenance
        </h1>
        <p style={{ margin: "0.75rem 0 0", color: "var(--text-muted)" }}>
          {maintenanceMessage}
        </p>
        <div
          style={{
            marginTop: "1.5rem",
            padding: "1rem",
            borderRadius: 16,
            background: "rgba(14, 165, 233, 0.08)",
            display: "grid",
            gap: "0.5rem",
          }}
        >
          <div style={{ display: "flex", justifyContent: "center", gap: "0.5rem" }}>
            <Activity size={18} color="#0ea5e9" />
            <span style={{ fontWeight: 600 }}>Expected availability:</span>
            <span>{maintenanceEta}</span>
          </div>
          <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--text-muted)" }}>
            Live traffic intelligence and alerts are temporarily paused. Your data is safe.
          </p>
        </div>
        <div
          style={{
            marginTop: "1.75rem",
            display: "flex",
            justifyContent: "center",
            gap: "0.75rem",
            flexWrap: "wrap",
          }}
        >
          <button className="btn-primary" onClick={() => window.location.reload()}>
            Check again
          </button>
          {maintenanceStatusUrl ? (
            <a className="btn-secondary" href={maintenanceStatusUrl} target="_blank" rel="noreferrer">
              Status updates
            </a>
          ) : null}
        </div>
      </motion.div>
    </div>
  );
}
