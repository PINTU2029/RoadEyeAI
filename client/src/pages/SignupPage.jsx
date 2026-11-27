import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../modules/auth/AuthContext";
import { useTranslation } from "../hooks/useTranslation";
import { motion } from "framer-motion";
import { UserPlus, User, Mail, Lock, AlertCircle, ChevronLeft, Moon, Sun, Globe } from "lucide-react";

export function SignupPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [theme, setTheme] = useState(() => {
    const stored = localStorage.getItem("roadeye_theme");
    return stored || "dark";
  });
  const { register, isLoading } = useAuth();
  const navigate = useNavigate();
  const { t, lang, setLang } = useTranslation();

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      await register({ name, email, password });
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err.message);
    }
  }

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
    <div className="auth-shell">
      <div className="auth-top-controls">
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
          className="theme-toggle"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          title="Toggle theme"
        >
          {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </div>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="auth-card"
      >
        <Link
          to="/"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            color: 'var(--text-muted)',
            textDecoration: 'none',
            fontSize: '0.9rem',
            marginBottom: '2rem'
          }}
        >
          <ChevronLeft size={16} /> {t('common.back')} to home
        </Link>

        <div className="auth-header">
          <motion.div
            initial={{ scale: 0.8 }}
            animate={{ scale: 1 }}
            className="auth-icon"
          >
            <UserPlus size={28} />
          </motion.div>
          <h2 className="display-font auth-title">{t('signup.title')}</h2>
          <p className="auth-subtitle">Join the smart city intelligence grid.</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          {error && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              style={{ 
                background: 'rgba(239, 68, 68, 0.1)', 
                color: 'var(--danger)', 
                padding: '1rem', 
                borderRadius: '10px',
                fontSize: '0.9rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                border: '1px solid rgba(239, 68, 68, 0.2)'
              }}
            >
              <AlertCircle size={18} />
              {error}
            </motion.div>
          )}

          <div className="auth-field">
            <label className="auth-label"><User size={14} /> {t('signup.name')}</label>
            <div className="auth-input-wrap">
              <span className="auth-input-icon"><User size={16} /></span>
              <input
                className="auth-input"
                placeholder="John Doe"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="auth-field">
            <label className="auth-label"><Mail size={14} /> {t('signup.email')}</label>
            <div className="auth-input-wrap">
              <span className="auth-input-icon"><Mail size={16} /></span>
              <input
                className="auth-input"
                type="email"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="auth-field">
            <label className="auth-label"><Lock size={14} /> {t('signup.password')}</label>
            <div className="auth-input-wrap">
              <span className="auth-input-icon"><Lock size={16} /></span>
              <input
                className="auth-input"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <button type="submit" className="auth-submit" disabled={isLoading}>
            {isLoading ? "Creating Account..." : t('signup.submit')}
          </button>

          <p className="auth-footer">
            {t('signup.hasAccount')} <Link to="/login" style={{ color: 'var(--primary)', textDecoration: 'none', fontWeight: 600 }}>{t('signup.login')}</Link>
          </p>
          
          <p className="auth-footer" style={{ marginTop: '0.5rem', fontSize: '0.8rem' }}>
            By signing up, you agree to our <Link to="/privacy" style={{ color: 'var(--primary)', textDecoration: 'none' }}>Privacy Policy</Link>
          </p>
        </form>
      </motion.div>
    </div>
  );
}

export default SignupPage;
