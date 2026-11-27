import { useEffect, useState } from "react";
import { io } from "socket.io-client";
import { useAuth } from "../modules/auth/AuthContext";
import { alertsApi } from "../services/apiClient";
import { motion, AnimatePresence } from "framer-motion";
import { Bell, AlertCircle, Info, ShieldAlert, Clock, MapPin } from "lucide-react";

const socketUrl = import.meta.env.VITE_SOCKET_URL || "http://localhost:4000";

export function AlertsPage() {
  const { accessToken } = useAuth();
  const [alerts, setAlerts] = useState([]);

  useEffect(() => {
    alertsApi
      .listAlerts(accessToken)
      .then((data) => setAlerts(data?.data || []))
      .catch(() => setAlerts([]));
  }, [accessToken]);

  useEffect(() => {
    const socket = io(socketUrl);
    socket.on("traffic:alert", (alert) => {
      setAlerts((current) => [alert, ...current].slice(0, 25));
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const getAlertIcon = (type) => {
    const t = type?.toLowerCase() || "";
    if (t.includes("accident") || t.includes("danger")) return <ShieldAlert className="text-red-400" />;
    if (t.includes("congestion") || t.includes("traffic")) return <AlertCircle className="text-amber-400" />;
    return <Info className="text-blue-400" />;
  };

  return (
    <section className="stack">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <div>
          <h2 className="display-font" style={{ margin: 0, fontSize: '1.8rem' }}>Live System Alerts</h2>
          <p style={{ color: 'var(--text-muted)', margin: '0.25rem 0 0' }}>Real-time updates from AI monitors and citizen reports</p>
        </div>
        <div className="surface-soft" style={{ padding: '0.5rem 1rem', borderRadius: '12px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <div className="pulse" style={{ width: '8px', height: '8px', background: '#3b82f6', borderRadius: '50%' }}></div>
          Listening for events...
        </div>
      </div>

      <div className="stack" style={{ gap: '1rem' }}>
        <AnimatePresence mode="popLayout">
          {alerts.length === 0 ? (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="card" 
              style={{ textAlign: 'center', padding: '4rem 2rem', color: 'var(--text-muted)' }}
            >
              <Bell size={48} style={{ opacity: 0.1, marginBottom: '1rem' }} />
              <p>No active alerts at this moment.</p>
            </motion.div>
          ) : (
            alerts.map((alert, index) => (
              <motion.article 
                layout
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="card glass" 
                key={`${alert.id || alert.type}-${index}`}
                style={{ 
                  display: 'flex', 
                  gap: '1.5rem', 
                  alignItems: 'flex-start',
                  borderLeft: `4px solid ${alert.type?.toLowerCase().includes('accident') ? 'var(--danger)' : 'var(--warning)'}`
                }}
              >
                <div style={{ 
                  background: 'var(--bg-accent)', 
                  padding: '0.75rem', 
                  borderRadius: '12px' 
                }}>
                  {getAlertIcon(alert.type)}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                    <h3 style={{ margin: 0, fontSize: '1.1rem' }}>{alert.type || "Traffic Alert"}</h3>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                      <Clock size={12} /> {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <p style={{ margin: 0, color: 'var(--text-muted)', lineHeight: 1.5 }}>{alert.message || "No message available."}</p>
                  {alert.location && (
                    <div style={{ marginTop: '0.75rem', fontSize: '0.8rem', color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <MapPin size={14} /> {alert.location}
                    </div>
                  )}
                </div>
              </motion.article>
            ))
          )}
        </AnimatePresence>
      </div>
      
      <style>{`
        .pulse {
          animation: pulse-animation 2s infinite;
        }
        @keyframes pulse-animation {
          0% { box-shadow: 0 0 0 0px rgba(59, 130, 246, 0.4); }
          100% { box-shadow: 0 0 0 10px rgba(59, 130, 246, 0); }
        }
      `}</style>
    </section>
  );
}
