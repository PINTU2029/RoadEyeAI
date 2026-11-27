import { useEffect, useState } from "react";
import { App as CapacitorApp } from "@capacitor/app";
import { Browser } from "@capacitor/browser";
import { Capacitor } from "@capacitor/core";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../modules/auth/AuthContext";
import { useTranslation } from "../hooks/useTranslation";
import { API_BASE_URL } from "../services/apiClient";
import { motion } from "framer-motion";
import { LogIn, Mail, Lock, AlertCircle, Moon, Sun, Globe } from "lucide-react";

export function LoginPage() {
  const [email, setEmail] = useState("citizen@example.com");
  const [password, setPassword] = useState("StrongPass@123");
  const [error, setError] = useState("");
  const [theme, setTheme] = useState(() => {
    const stored = localStorage.getItem("roadeye_theme");
    return stored || "dark";
  });
  const { login, googleLogin, mobileGoogleExchange, isLoading } = useAuth();
  const { t, lang, setLang } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || "/dashboard";
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  const mobileRedirectUri =
    import.meta.env.VITE_MOBILE_REDIRECT_URI || "com.smarttraffic.client://auth/callback";
  const isNativePlatform = Capacitor.isNativePlatform();

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    try {
      await login({ email, password });
      navigate(redirectTo, { replace: true });
    } catch (submitError) {
      setError(submitError.message);
    }
  }

  useEffect(() => {
    if (isNativePlatform) return;
    if (!googleClientId) return;
    if (window.google?.accounts?.id) return;
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => {
      try {
        window.google.accounts.id.initialize({
          client_id: googleClientId,
          callback: async (resp) => {
            try {
              setError("");
              await googleLogin(resp.credential);
              navigate(redirectTo, { replace: true });
            } catch (err) {
              setError(err.message || "Google login failed");
            }
          },
        });
        window.google.accounts.id.renderButton(document.getElementById("google-signin-button"), {
          theme: "outline",
          size: "large",
        });
      } catch (e) {
        // ignore
      }
    };
    document.body.appendChild(script);
    return () => {
      // do not remove script to avoid reloading during SPA navigation
    };
  }, [googleClientId, isNativePlatform, navigate, redirectTo, googleLogin]);

  useEffect(() => {
    if (!isNativePlatform) return;

    let handle = null;
    (async () => {
      handle = await CapacitorApp.addListener("appUrlOpen", async ({ url }) => {
        if (!url || !url.startsWith(mobileRedirectUri)) return;
        const parsed = new URL(url);
        const code = parsed.searchParams.get("code");
        const oauthError = parsed.searchParams.get("error");

        if (oauthError) {
          await Browser.close();
          setError(oauthError);
          return;
        }
        if (!code) return;

        try {
          setError("");
          await mobileGoogleExchange(code);
          await Browser.close();
          navigate(redirectTo, { replace: true });
        } catch (err) {
          setError(err.message || "Google login failed");
        }
      });
    })();

    return () => {
      if (handle) handle.remove();
    };
  }, [isNativePlatform, mobileRedirectUri, mobileGoogleExchange, navigate, redirectTo]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    localStorage.setItem("roadeye_theme", theme);
  }, [theme]);

  async function handleNativeGoogleLogin() {
    try {
      setError("");
      const startUrl = `${API_BASE_URL}/auth/google/mobile/start?redirectUri=${encodeURIComponent(mobileRedirectUri)}`;
      await Browser.open({ url: startUrl });
    } catch (err) {
      setError(err.message || "Unable to start Google login");
    }
  }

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
        <div className="auth-header">
          <motion.div
            initial={{ scale: 0.8 }}
            animate={{ scale: 1 }}
            className="auth-icon"
          >
            <LogIn size={28} />
          </motion.div>
          <h2 className="display-font auth-title">{t('login.title')}</h2>
          <p className="auth-subtitle">Access the smart city intelligence grid.</p>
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
            <label className="auth-label"><Mail size={14} /> {t('login.email')}</label>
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
            <label className="auth-label"><Lock size={14} /> {t('login.password')}</label>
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
            {isLoading ? "Signing in..." : t('login.submit')}
          </button>

          <div className="auth-divider">Or continue with</div>

          <div id="google-signin-button" style={{ display: 'flex', justifyContent: 'center' }}></div>
          
          {isNativePlatform && (
            <button 
              type="button" 
              onClick={handleNativeGoogleLogin}
              style={{ 
                width: '100%', 
                background: 'white', 
                color: '#333', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center', 
                gap: '10px',
                border: '1px solid #ddd'
              }}
            >
              Sign in with Google
            </button>
          )}

          <p className="auth-footer">
            {t('login.noAccount')} <Link to="/signup" style={{ color: 'var(--primary)', textDecoration: 'none', fontWeight: 600 }}>{t('login.signup')}</Link>
          </p>
        </form>
      </motion.div>
    </div>
  );
}
