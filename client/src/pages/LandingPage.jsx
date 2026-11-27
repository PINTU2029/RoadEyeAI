import React, { useEffect, useState } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { Link } from "react-router-dom";
import {
  ShieldAlert,
  Brain,
  Activity,
  Zap,
  ChevronRight,
  Video,
  Navigation,
  Shield,
  Users,
  Moon,
  Sun,
  Globe
} from "lucide-react";
import { useAuth } from "../modules/auth/AuthContext";
import { useTranslation } from "../hooks/useTranslation";

const LandingPage = () => {
  const { isAuthenticated, logoutRedirect, clearLogoutRedirect } = useAuth();
  const { t, lang, setLang } = useTranslation();
  const [theme, setTheme] = useState(() => {
    const stored = localStorage.getItem("roadeye_theme");
    return stored || "dark";
  });
  const { scrollY } = useScroll();
  const y1 = useTransform(scrollY, [0, 1000], [0, 200]);
  const y2 = useTransform(scrollY, [0, 1000], [0, -200]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    localStorage.setItem("roadeye_theme", theme);
  }, [theme]);

  useEffect(() => {
    if (logoutRedirect) {
      clearLogoutRedirect();
    }
  }, [logoutRedirect, clearLogoutRedirect]);

  const features = [
    { icon: <Video />, titleKey: 'landing.features.detection', descKey: 'landing.features.detectionDesc' },
    { icon: <Brain />, titleKey: 'landing.features.prediction', descKey: 'landing.features.predictionDesc' },
    { icon: <ShieldAlert />, titleKey: 'landing.features.emergency', descKey: 'landing.features.emergencyDesc' },
    { icon: <Navigation />, titleKey: 'landing.features.routing', descKey: 'landing.features.routingDesc' },
    { icon: <Shield />, titleKey: 'landing.features.violations', descKey: 'landing.features.violationsDesc' },
    { icon: <Users />, titleKey: 'landing.features.community', descKey: 'landing.features.communityDesc' }
  ];

  return (
    <div className="landing-shell">
      <header className="app-nav">
        <div className="app-nav-inner">
          <Link to="/" className="brand">
            <span className="brand-mark">
              <img src="/logo.svg?v=4" alt="RoadEyeAI Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
            </span>
            <span>RoadEye<span style={{ color: 'var(--primary-strong)' }}>AI</span></span>
          </Link>
          <div className="app-nav-actions">
            <div className="language-selector">
              <Globe size={18} />
              <select 
                value={lang}
                onChange={(e) => setLang(e.target.value)}
                className="language-select"
                title={t('navbar.language')}
              >
                <option value="en">EN</option>
                <option value="hi">HI</option>
                <option value="mr">MR</option>
              </select>
            </div>
            <button
              type="button"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="icon-button"
              title="Toggle theme"
              style={{ background: 'rgba(15, 23, 42, 0.08)', color: 'var(--text-main)' }}
            >
              {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            {isAuthenticated ? (
              <Link className="btn-primary" to="/dashboard">
                {t('landing.goToDashboard')}
              </Link>
            ) : (
              <>
                <Link className="app-nav-link" to="/login">{t('login.submit')}</Link>
                <Link className="btn-primary" to="/signup">{t('landing.cta')}</Link>
              </>
            )}
          </div>
        </div>
      </header>

      <section className="landing-hero">
        <div className="landing-grid" />
        <motion.div style={{ y: y1, top: '20%', left: '20%' }} className="landing-blob" />
        <motion.div style={{ y: y2, bottom: '15%', right: '20%' }} className="landing-blob" />

        <div className="landing-hero-inner">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.2 }}
            className="landing-pill"
          >
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--primary)' }} />
            {t('landing.systemStatus')}
          </motion.div>

          <motion.h1
            className="landing-hero-title"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
          >
            {t('landing.heroTitle')}
          </motion.h1>

          <motion.p
            className="landing-hero-sub"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 0.6 }}
          >
            {t('landing.heroDesc')}
          </motion.p>

          <motion.div
            className="cta-group"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.8 }}
          >
            <Link to={isAuthenticated ? "/dashboard" : "/signup"} className="btn-primary">
              {isAuthenticated ? t('landing.goToDashboard') : t('landing.exploreCta')} <ChevronRight size={18} />
            </Link>
            <Link to={isAuthenticated ? "/dashboard" : "/login"} className="btn-secondary">
              {t('landing.watchDemo')}
            </Link>
          </motion.div>
        </div>
      </section>

      <section className="landing-section landing-section-muted">
        <div className="section-inner">
          <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
            <h2 className="display-font" style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>{t('landing.coreCapabilities')}</h2>
            <p style={{ color: 'var(--text-muted)', maxWidth: 640, margin: '0 auto' }}>
              {t('landing.capabilitiesDesc')}
            </p>
          </div>

          <div className="feature-grid">
            {features.map((feature, i) => (
              <motion.div
                key={feature.titleKey}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="feature-card"
              >
                <div className="feature-icon">{feature.icon}</div>
                <h3 style={{ margin: 0, fontSize: '1.25rem' }}>{t(feature.titleKey)}</h3>
                <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>{t(feature.descKey)}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="landing-section cinematic-section">
        <div className="cinematic-grid" />
        <div className="section-inner cinematic-inner">
          <div>
            <div className="landing-pill" style={{ background: 'rgba(239, 68, 68, 0.2)', borderColor: 'rgba(239, 68, 68, 0.3)', color: '#f87171' }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#ef4444' }} />
              LIVE SURVEILLANCE
            </div>
            <h2 className="display-font" style={{ fontSize: '2.8rem', marginTop: '1.5rem' }}>City-Scale Active Monitoring</h2>
            <p style={{ color: '#94a3b8', maxWidth: 560 }}>
              RoadEye AI processes thousands of camera streams simultaneously, instantly identifying traffic anomalies, accidents, and violations with 99.8% precision.
            </p>
            <div style={{ marginTop: '1.5rem', color: '#67e8f9', fontFamily: 'var(--font-body)', fontSize: '0.9rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <Activity size={16} /> [SYS] Identifying License Plates (ALPR)...
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Zap size={16} /> [SYS] Tracking velocity vectors...
              </div>
            </div>
          </div>

          <motion.div
            className="card"
            style={{ background: '#0f172a', borderColor: '#1e293b', aspectRatio: '16/9', position: 'relative' }}
            initial={{ rotateY: 20, opacity: 0 }}
            whileInView={{ rotateY: 0, opacity: 1 }}
            transition={{ duration: 1 }}
            viewport={{ once: true }}
          >
            <div style={{ position: 'absolute', inset: 0, background: '#0b1220', display: 'grid', placeItems: 'center', color: '#475569' }}>
              Stream Encrypted
            </div>
            <motion.div
              style={{ position: 'absolute', top: '25%', left: '20%', width: 140, height: 90, border: '2px solid #22c55e', background: 'rgba(34, 197, 94, 0.1)', padding: 4 }}
              initial={{ opacity: 0, scale: 1.2 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ repeat: Infinity, duration: 2, repeatType: "mirror" }}
            >
              <div style={{ background: '#22c55e', color: '#0f172a', fontSize: 10, fontWeight: 700, padding: '2px 4px', width: 'fit-content' }}>CAR: 85km/h</div>
            </motion.div>
            <motion.div
              style={{ position: 'absolute', top: '50%', right: '30%', width: 70, height: 70, border: '2px solid #ef4444', background: 'rgba(239, 68, 68, 0.2)', padding: 4 }}
              animate={{ opacity: [0, 1, 0] }}
              transition={{ repeat: Infinity, duration: 1.5 }}
            >
              <div style={{ background: '#ef4444', color: 'white', fontSize: 10, fontWeight: 700, padding: '2px 4px', width: 'fit-content' }}>OVERSPEED</div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      <footer style={{ padding: '3rem 1.5rem', textAlign: 'center', borderTop: '1px solid rgba(148, 163, 184, 0.25)' }}>
        <p style={{ color: 'var(--text-muted)' }}>© 2026 RoadEyeAI Management Systems. All rights reserved.</p>
        <div style={{ display: 'flex', gap: '2rem', justifyContent: 'center', marginTop: '1rem' }}>
          <Link to="/privacy" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '0.9rem' }}>Privacy Policy</Link>
          <Link to="/trust" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '0.9rem' }}>Trust & Safety</Link>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
