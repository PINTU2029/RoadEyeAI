import { createContext, useContext, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";

const TrafficContext = createContext();

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:4000";
const ACCIDENT_CONFIDENCE = Number.parseFloat(import.meta.env.VITE_ACCIDENT_CONFIDENCE || "0.5");
const ACCIDENT_MIN_STREAK = Number.parseInt(import.meta.env.VITE_ACCIDENT_MIN_STREAK || "3", 10);

export function TrafficProvider({ children }) {
  const [telemetry, setTelemetry] = useState(null);
  const [history, setHistory] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [source, setSource] = useState(null);
  const accidentStreakRef = useRef(0);

  const enrichTelemetry = (payload) => {
    if (!payload) return payload;
    const accidents = Array.isArray(payload.accidents) ? payload.accidents : [];
    const confidentAccidents = accidents.filter(
      (item) => Number(item?.confidence || 0) >= ACCIDENT_CONFIDENCE
    );
    const accidentCandidateCount = confidentAccidents.length || payload.accidentCount || 0;
    const hasAccident = accidentCandidateCount > 0 || Boolean(payload.accidentDetected);

    if (hasAccident) {
      accidentStreakRef.current += 1;
    } else {
      accidentStreakRef.current = 0;
    }

    const accidentConfirmed = hasAccident && accidentStreakRef.current >= ACCIDENT_MIN_STREAK;

    return {
      ...payload,
      accidentCandidateCount,
      accidentStreak: accidentStreakRef.current,
      accidentConfirmed,
    };
  };

  useEffect(() => {
    fetch(`${API_BASE}/api/ingest/state`)
      .then((res) => res.json())
      .then((data) => {
        if (data.latest) {
          const enriched = enrichTelemetry(data.latest);
          // console.debug("[admin] telemetry:state", enriched);
          setTelemetry(enriched);
          setAlerts(enriched?.alerts || []);
        }
        if (data.history) {
          setHistory(data.history.reverse());
        }
      })
      .catch(() => {});

    const socket = io(API_BASE, { transports: ["websocket"] });
    socket.on("telemetry:update", (payload) => {
      const enriched = enrichTelemetry(payload);
      // console.debug("[admin] telemetry:update", enriched);
      setTelemetry(enriched);
      setHistory((prev) => {
        const next = [...prev, enriched];
        if (next.length > 50) next.shift();
        return next;
      });
      if (enriched?.alerts?.length) {
        setAlerts(enriched.alerts);
      }
    });
    socket.on("telemetry:alerts", (nextAlerts) => {
      setAlerts(nextAlerts || []);
    });

    return () => socket.close();
  }, []);

  const clearTelemetry = async () => {
    try {
      await fetch(`${API_BASE}/api/ingest/state`, { method: "DELETE" });
    } catch (_error) {
      // Ignore backend failures; still clear local state.
    }
    setTelemetry(null);
  };

  const clearAlerts = () => {
    setAlerts([]);
  };

  return (
    <TrafficContext.Provider value={{ telemetry, history, alerts, source, setSource, API_BASE, clearTelemetry, clearAlerts }}>
      {children}
    </TrafficContext.Provider>
  );
}

export function useTraffic() {
  const context = useContext(TrafficContext);
  if (!context) {
    throw new Error("useTraffic must be used within a TrafficProvider");
  }
  return context;
}
