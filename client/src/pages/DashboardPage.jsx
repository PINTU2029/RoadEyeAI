import { useEffect, useState } from "react";
import { dashboardApi } from "../services/apiClient";
import { useAuth } from "../modules/auth/AuthContext";
import { useTranslation } from "../hooks/useTranslation";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  Clock,
  CheckCircle2,
  Activity,
  Zap,
  Star
} from "lucide-react";
import { PredictionChart } from "../components/PredictionChart";

const fallbackSummary = {
  activeCongestionZones: 3,
  predictedPeakWindow: "18:00-20:00",
  accidentRiskAreas: ["Ring Road", "City Square"],
  validatedReportsToday: 27,
};

export function DashboardPage() {
  const { accessToken } = useAuth();
  const { t } = useTranslation();
  const [summary, setSummary] = useState(fallbackSummary);

  useEffect(() => {
    dashboardApi
      .getSummary(accessToken)
      .then((data) => setSummary(data?.data || fallbackSummary))
      .catch(() => setSummary(fallbackSummary));
  }, [accessToken]);

  const cards = [
    {
      title: t('dashboard.trafficLevel'),
      value: `${summary.activeCongestionZones} active zones`,
      icon: Activity,
      iconColor: "#60a5fa",
      color: "rgba(59, 130, 246, 0.1)"
    },
    {
      title: t('predictions.peakHours'),
      value: summary.predictedPeakWindow,
      icon: Clock,
      iconColor: "#fbbf24",
      color: "rgba(245, 158, 11, 0.1)"
    },
    {
      title: t('dashboard.safetyScore'),
      value: summary.accidentRiskAreas.join(", "),
      icon: AlertTriangle,
      iconColor: "#f87171",
      color: "rgba(239, 68, 68, 0.1)"
    },
    {
      title: t('report.submit'),
      value: `${summary.validatedReportsToday} today`,
      icon: CheckCircle2,
      iconColor: "#34d399",
      color: "rgba(16, 185, 129, 0.1)"
    }
  ];

  const gamification = {
    points: 1280,
    level: 6,
    trustScore: 94,
  };

  return (
    <section className="stack" style={{ gap: '2rem' }}>
      <div className="card" style={{
        padding: '1.5rem',
        borderRadius: '20px',
        position: 'relative',
        overflow: 'hidden'
      }}>
        <div style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(rgba(34,211,238,0.06)_1px,transparent_1px),linear-gradient(90deg,rgba(34,211,238,0.06)_1px,transparent_1px)',
          backgroundSize: '20px 20px',
          opacity: 0.5,
          pointerEvents: 'none'
        }} />

        <div style={{ position: 'relative', zIndex: 1, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1.5rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.35rem' }}>
              <h2 className="display-font" style={{ margin: 0, fontSize: '1.9rem' }}>{t('dashboard.title')}</h2>
              <span style={{
                background: 'rgba(34, 197, 94, 0.15)',
                color: 'var(--success)',
                fontSize: '0.65rem',
                fontWeight: 800,
                letterSpacing: '0.12em',
                padding: '0.2rem 0.5rem',
                borderRadius: '999px',
                border: '1px solid rgba(34,197,94,0.35)'
              }}>
                OPTIMAL
              </span>
            </div>
            <p style={{ color: 'var(--text-muted)', margin: 0 }}>Monitoring Sector 7 - Downtown District</p>
          </div>

          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            background: 'rgba(15, 23, 42, 0.04)',
            border: '1px solid rgba(148, 163, 184, 0.2)',
            padding: '0.85rem 1rem',
            borderRadius: '14px'
          }}>
            <div style={{ textAlign: 'center', padding: '0 0.75rem', borderRight: '1px solid rgba(148,163,184,0.2)' }}>
              <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontWeight: 700, letterSpacing: '0.12em' }}>TOTAL XP</div>
              <div style={{ fontWeight: 900, color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '0.25rem', justifyContent: 'center' }}>
                <Zap size={14} /> {gamification.points}
              </div>
            </div>
            <div style={{ textAlign: 'center', padding: '0 0.75rem', borderRight: '1px solid rgba(148,163,184,0.2)' }}>
              <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontWeight: 700, letterSpacing: '0.12em' }}>LEVEL</div>
              <div style={{ fontWeight: 900, color: '#a855f7' }}>{gamification.level}</div>
            </div>
            <div style={{ textAlign: 'center', padding: '0 0.75rem' }}>
              <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontWeight: 700, letterSpacing: '0.12em' }}>TRUST</div>
              <div style={{ fontWeight: 900, color: 'var(--success)', display: 'flex', alignItems: 'center', gap: '0.25rem', justifyContent: 'center' }}>
                {gamification.trustScore} <Star size={12} style={{ fill: 'currentColor' }} />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
        {cards.map((card, idx) => (
          <motion.article
            key={card.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1 }}
            className="card"
            style={{ display: 'flex', flexDirection: 'column', gap: '1rem', minHeight: '140px', position: 'relative', overflow: 'hidden' }}
          >
            <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(135deg, rgba(255,255,255,0.35), transparent)', opacity: 0.6 }} />
            <div style={{
              background: card.color,
              width: 44,
              height: 44,
              borderRadius: 12,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <card.icon size={22} color={card.iconColor} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 700, letterSpacing: '0.08em' }}>{card.title.toUpperCase()}</h3>
              <p style={{ margin: '0.4rem 0 0', fontSize: '1.4rem', fontWeight: 900 }}>{card.value}</p>
            </div>
          </motion.article>
        ))}
      </div>

      <div className="grid" style={{ gridTemplateColumns: '2fr 1fr' }}>
        <PredictionChart />

        <article className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <h3 className="display-font" style={{ margin: 0, fontSize: '1.1rem' }}>Active Incidents</h3>
          <div className="stack" style={{ gap: '0.75rem' }}>
            {[
              { title: "Collision Detected", loc: "Highway M4, km 12", time: "2m ago" },
              { title: "Heavy Rain Warning", loc: "Northern District", time: "15m ago" },
              { title: "Severe Congestion", loc: "Bridge Crossing", time: "32m ago" },
            ].map((incident) => (
              <div key={incident.title} style={{
                padding: '0.85rem',
                background: 'var(--bg-accent)',
                borderRadius: '12px',
                fontSize: '0.85rem',
                borderLeft: '3px solid var(--primary)'
              }}>
                <div style={{ fontWeight: 700 }}>{incident.title}</div>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>{incident.loc}</div>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.7rem', marginTop: '0.35rem' }}>{incident.time}</div>
              </div>
            ))}
          </div>
        </article>
      </div>
    </section>
  );
}
