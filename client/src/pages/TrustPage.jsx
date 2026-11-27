import { useEffect, useState } from "react";
import { useAuth } from "../modules/auth/AuthContext";
import { trustApi } from "../services/apiClient";
import { motion } from "framer-motion";
import { Shield, Award, CheckCircle, XCircle, Target, Info } from "lucide-react";

const fallbackTrust = {
  score: 72,
  level: "Silver",
  acceptedReports: 14,
  rejectedReports: 3,
  consistencyFactor: 0.88,
};

export function TrustPage() {
  const { accessToken } = useAuth();
  const [trust, setTrust] = useState(fallbackTrust);

  useEffect(() => {
    trustApi
      .getMyTrust(accessToken)
      .then((data) => setTrust(data?.data || fallbackTrust))
      .catch(() => setTrust(fallbackTrust));
  }, [accessToken]);

  const stats = [
    { title: "Current Score", value: trust.score, icon: <Shield className="text-primary" />, color: "var(--primary-glow)" },
    { title: "Trust Level", value: trust.level, icon: <Award className="text-amber-400" />, color: "rgba(245, 158, 11, 0.1)" },
    { title: "Accuracy", value: `${Math.round(trust.consistencyFactor * 100)}%`, icon: <Target className="text-emerald-400" />, color: "rgba(16, 185, 129, 0.1)" }
  ];

  return (
    <section className="stack">
      <div style={{ marginBottom: '1.5rem' }}>
        <h2 className="display-font" style={{ margin: 0, fontSize: '1.8rem' }}>Citizen Trust Profile</h2>
        <p style={{ color: 'var(--text-muted)', margin: '0.25rem 0 0' }}>Your reputation within the intelligence network</p>
      </div>

      <div className="grid">
        {stats.map((stat, idx) => (
          <motion.article 
            key={idx}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1 }}
            className="card"
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', padding: '2.5rem' }}
          >
            <div style={{ 
              background: stat.color, 
              padding: '1rem', 
              borderRadius: '50%', 
              marginBottom: '1rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              {stat.icon}
            </div>
            <h3 style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-muted)', fontWeight: 500 }}>{stat.title}</h3>
            <p style={{ margin: '0.5rem 0 0', fontSize: '2rem', fontWeight: 800, fontFamily: 'var(--font-display)' }}>{stat.value}</p>
          </motion.article>
        ))}
      </div>

      <div className="grid" style={{ gridTemplateColumns: '1.5fr 1fr', marginTop: '1rem' }}>
        <article className="card glass stack" style={{ padding: '2rem' }}>
          <h3 className="display-font" style={{ fontSize: '1.2rem', margin: 0 }}>Report Accuracy Snapshot</h3>
          <div style={{ display: 'flex', gap: '2rem', marginTop: '1.5rem' }}>
            <div style={{ flex: 1, background: 'rgba(16, 185, 129, 0.08)', padding: '1.5rem', borderRadius: '16px', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--accent)', marginBottom: '0.5rem' }}>
                <CheckCircle size={18} />
                <span style={{ fontWeight: 600 }}>Accepted</span>
              </div>
              <div style={{ fontSize: '2rem', fontWeight: 700 }}>{trust.acceptedReports}</div>
            </div>
            <div style={{ flex: 1, background: 'rgba(239, 68, 68, 0.08)', padding: '1.5rem', borderRadius: '16px', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--danger)', marginBottom: '0.5rem' }}>
                <XCircle size={18} />
                <span style={{ fontWeight: 600 }}>Rejected</span>
              </div>
              <div style={{ fontSize: '2rem', fontWeight: 700 }}>{trust.rejectedReports}</div>
            </div>
          </div>
        </article>

        <article className="card glass" style={{ padding: '2rem' }}>
          <h3 className="display-font" style={{ fontSize: '1.1rem', margin: '0 0 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Info size={18} className="text-primary" />
            Level Thresholds
          </h3>
          <div className="stack" style={{ gap: '0.75rem' }}>
            {[
              { label: 'Traffic Guardian', range: '85+', color: 'var(--primary)' },
              { label: 'Gold Member', range: '70-84', color: '#f59e0b' },
              { label: 'Silver Member', range: '40-69', color: '#94a3b8' },
              { label: 'Bronze Member', range: '0-39', color: '#b45309' },
            ].map(level => (
              <div key={level.label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', padding: '0.5rem', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                <span style={{ color: level.color, fontWeight: 600 }}>{level.label}</span>
                <span style={{ color: 'var(--text-muted)' }}>{level.range}</span>
              </div>
            ))}
          </div>
        </article>
      </div>
    </section>
  );
}
