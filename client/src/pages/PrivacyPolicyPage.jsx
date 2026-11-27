import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Shield, Lock, Eye, FileText, ChevronLeft, Mail, Moon, Sun } from "lucide-react";

export function PrivacyPolicyPage() {
  const [theme, setTheme] = useState(() => {
    const stored = localStorage.getItem("roadeye_theme");
    return stored || "dark";
  });
  const sections = [
    {
      icon: <Eye className="text-blue-400" />,
      title: "1. Information We Collect",
      content: "We collect location data to provide traffic management and accident prevention services. This includes your GPS coordinates when you use the report feature or enable real-time tracking."
    },
    {
      icon: <Lock className="text-emerald-400" />,
      title: "2. How We Use Your Information",
      content: "Your location data is used to identify traffic congestion areas, notify you of nearby accidents or hazards, and provide analytics for city traffic planning."
    },
    {
      icon: <Shield className="text-amber-400" />,
      title: "3. Data Sharing",
      content: "We do not sell your personal data. We may share anonymized, aggregated traffic data with municipal authorities for infrastructure improvement."
    },
    {
      icon: <FileText className="text-purple-400" />,
      title: "4. Permissions",
      content: "The app requires Location permissions to function effectively. You can revoke these permissions at any time through your device settings."
    }
  ];

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    localStorage.setItem("roadeye_theme", theme);
  }, [theme]);

  return (
    <div style={{ 
      minHeight: '100vh', 
      padding: '4rem 2rem', 
      background: 'var(--bg-main)'
    }}>
      <button
        type="button"
        className="theme-toggle"
        onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
        title="Toggle theme"
      >
        {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
      </button>
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        style={{ maxWidth: '800px', margin: '0 auto' }}
      >
        <Link to="/" style={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: '0.5rem', 
          color: 'var(--text-muted)', 
          textDecoration: 'none',
          marginBottom: '2rem'
        }}>
          <ChevronLeft size={18} /> Back to Home
        </Link>

        <div className="card glass" style={{ padding: '3rem' }}>
          <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
            <h1 className="display-font" style={{ fontSize: '2.5rem', margin: '0 0 0.5rem' }}>Privacy Policy</h1>
            <p style={{ color: 'var(--text-muted)' }}>Effective Date: May 5, 2026</p>
          </div>
          
          <div className="stack" style={{ gap: '2rem' }}>
            {sections.map((section, idx) => (
              <motion.section 
                key={idx}
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true }}
                style={{ display: 'flex', gap: '1.5rem' }}
              >
                <div style={{ marginTop: '0.25rem' }}>{section.icon}</div>
                <div>
                  <h3 className="display-font" style={{ fontSize: '1.2rem', margin: '0 0 0.75rem' }}>{section.title}</h3>
                  <p style={{ color: 'var(--text-muted)', lineHeight: 1.6, margin: 0 }}>{section.content}</p>
                </div>
              </motion.section>
            ))}

            <motion.section 
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              style={{ 
                marginTop: '2rem', 
                padding: '2rem', 
                borderRadius: '16px', 
                textAlign: 'center'
              }}
              className="surface-soft"
            >
              <h3 className="display-font" style={{ margin: '0 0 1rem' }}>5. Contact Us</h3>
              <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
                If you have questions about this policy, contact our privacy team.
              </p>
              <a href="mailto:privacy@smarttraffic.com" className="primary" style={{ 
                textDecoration: 'none', 
                display: 'inline-flex', 
                alignItems: 'center', 
                gap: '0.5rem',
                background: 'var(--bg-accent)',
                padding: '0.75rem 1.5rem',
                borderRadius: '10px',
                color: 'var(--text-main)',
                fontWeight: 600,
                border: '1px solid rgba(148, 163, 184, 0.2)'
              }}>
                <Mail size={18} /> privacy@smarttraffic.com
              </a>
            </motion.section>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
