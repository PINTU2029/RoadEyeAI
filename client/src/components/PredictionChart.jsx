import { useEffect, useMemo, useState } from "react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { BrainCircuit } from "lucide-react";
import { io } from "socket.io-client";

const API_ROOT = (import.meta.env.VITE_API_BASE_URL || "http://localhost:4000/api").replace(/\/api\/?$/, "");
const API_BASE = `${API_ROOT}/api`;

export function PredictionChart() {
  const [history, setHistory] = useState([]);

  useEffect(() => {
    let isMounted = true;

    fetch(`${API_BASE}/ingest/state`)
      .then((res) => res.json())
      .then((data) => {
        if (!isMounted) return;
        if (Array.isArray(data?.history)) {
          setHistory(data.history.slice().reverse());
        }
      })
      .catch(() => {});

    const socket = io(API_ROOT, { transports: ["websocket"] });
    socket.on("telemetry:update", (payload) => {
      setHistory((prev) => {
        const next = [...prev, payload];
        if (next.length > 50) next.shift();
        return next;
      });
    });

    return () => {
      isMounted = false;
      socket.close();
    };
  }, []);

  const chartData = useMemo(() => {
    if (!history || history.length === 0) return [];

    return history.map((item) => {
      const date = new Date(item.timestamp);
      return {
        time: date.toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }),
        actual: item.vehicleCounts?.total || 0,
        predicted: Math.round(item.prediction) || null,
      };
    });
  }, [history]);

  return (
    <article className="card glass" style={{ minHeight: "300px", display: "flex", flexDirection: "column" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1rem" }}>
        <h3 className="display-font" style={{ margin: 0, fontSize: "1.1rem", color: "var(--text-main)", display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <BrainCircuit size={18} color="var(--primary)" />
          Traffic Density Analytics
        </h3>
        <div style={{
          display: "flex",
          alignItems: "center",
          gap: "0.5rem",
          padding: "0.2rem 0.6rem",
          borderRadius: "999px",
          fontSize: "0.7rem",
          fontWeight: 600,
          color: "#a5b4fc",
          background: "rgba(99, 102, 241, 0.15)",
          border: "1px solid rgba(99, 102, 241, 0.35)",
        }}>
          <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "#6366f1", boxShadow: "0 0 8px rgba(99, 102, 241, 0.6)" }}></span>
          AI MODEL ACTIVE
        </div>
      </div>

      <div style={{ flex: 1, minHeight: "200px" }}>
        {chartData.length === 0 ? (
          <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-muted)" }}>
            Waiting for telemetry data...
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorActual" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colorPredicted" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
              <XAxis dataKey="time" stroke="#64748b" tick={{ fill: "#64748b", fontSize: 10 }} tickLine={false} axisLine={false} />
              <YAxis stroke="#64748b" tick={{ fill: "#64748b", fontSize: 12 }} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "rgba(6, 8, 12, 0.9)",
                  border: "1px solid rgba(255, 255, 255, 0.08)",
                  borderRadius: "10px",
                }}
                itemStyle={{ color: "#f8fafc" }}
              />
              <Area type="monotone" dataKey="actual" stroke="#3b82f6" strokeWidth={2} fillOpacity={1} fill="url(#colorActual)" isAnimationActive={false} />
              <Area type="monotone" dataKey="predicted" stroke="#8b5cf6" strokeWidth={2} strokeDasharray="5 5" fillOpacity={1} fill="url(#colorPredicted)" isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      <div style={{ marginTop: "1rem", display: "flex", gap: "1.5rem", fontSize: "0.75rem", color: "var(--text-muted)", justifyContent: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
          <span style={{ width: "14px", height: "3px", background: "#3b82f6", borderRadius: "999px" }}></span>
          Actual
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
          <span style={{ width: "14px", height: "3px", background: "#8b5cf6", borderRadius: "999px", border: "1px dashed rgba(139, 92, 246, 0.9)" }}></span>
          Predicted
        </div>
      </div>
    </article>
  );
}
