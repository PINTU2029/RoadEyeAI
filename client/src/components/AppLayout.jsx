import { useState } from "react";
import { NavLink, Outlet, Link } from "react-router-dom";
import { useAuth } from "../modules/auth/AuthContext";
import { useTranslation } from "../hooks/useTranslation";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  Brain,
  FileText,
  Users,
  BookOpen,
  User,
  ShieldCheck,
  Bell,
  LogOut,
  Globe,
  Menu,
  X
} from "lucide-react";

const navLinks = [
  { to: "/dashboard", label: "Dashboard", icon: <LayoutDashboard size={18} /> },
  { to: "/predictions", label: "Predictions", icon: <Brain size={18} /> },
  { to: "/report", label: "Report", icon: <FileText size={18} /> },
  { to: "/community", label: "Community", icon: <Users size={18} /> },
  { to: "/library", label: "Library", icon: <BookOpen size={18} /> },
  { to: "/profile", label: "Profile", icon: <User size={18} /> },
];

export function AppLayout() {
  const { profile, logout } = useAuth();
  const { lang, setLang, t } = useTranslation();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout({ redirectTo: "/landing" });
  };

  return (
    <div className="app-shell">
      <header className="app-nav">
        <div className="app-nav-inner">
          <Link to="/" className="brand">
            <span className="brand-mark">
              <img src="/logo.svg?v=4" alt="RoadEyeAI Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
            </span>
            <span>RoadEye<span style={{ color: 'var(--primary-strong)' }}>AI</span></span>
          </Link>

          <nav className="app-nav-links">
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  isActive ? "app-nav-link active" : "app-nav-link"
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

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
            <div className="user-meta">
              <strong>{profile?.name || "Citizen User"}</strong>
              <span>{profile?.role || "Citizen"}</span>
            </div>
            <div className="avatar-badge">{profile?.name?.charAt(0) || "U"}</div>
            <button onClick={handleLogout} className="icon-button logout-desktop" title={t('navbar.logout')}>
              <LogOut size={18} />
            </button>
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="hamburger-button"
              aria-label="Toggle navigation menu"
              title="Menu"
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {menuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMenuOpen(false)}
              className="mobile-menu-backdrop"
            />
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 220 }}
              className="mobile-menu-drawer"
            >
              <div className="mobile-menu-header">
                <Link to="/" className="brand" onClick={() => setMenuOpen(false)}>
                  <span className="brand-mark">
                    <img src="/logo.svg?v=4" alt="RoadEyeAI Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                  </span>
                  <span>RoadEye<span style={{ color: 'var(--primary-strong)' }}>AI</span></span>
                </Link>
                <button
                  onClick={() => setMenuOpen(false)}
                  className="close-button"
                  aria-label="Close menu"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="mobile-user-profile">
                <div className="avatar-badge" style={{ width: 42, height: 42, fontSize: "1.1rem" }}>
                  {profile?.name?.charAt(0) || "U"}
                </div>
                <div style={{ textAlign: "left" }}>
                  <div style={{ fontWeight: 700, fontSize: "0.95rem" }}>{profile?.name || "Citizen User"}</div>
                  <div style={{ fontSize: "0.7rem", color: "var(--primary-strong)", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                    {profile?.role || "Citizen"}
                  </div>
                </div>
              </div>

              <nav className="mobile-menu-links">
                {navLinks.map((link) => (
                  <NavLink
                    key={link.to}
                    to={link.to}
                    onClick={() => setMenuOpen(false)}
                    className={({ isActive }) =>
                      isActive ? "mobile-menu-link active" : "mobile-menu-link"
                    }
                  >
                    <span className="link-icon">{link.icon}</span>
                    <span>{link.label}</span>
                  </NavLink>
                ))}
              </nav>

              <div className="mobile-menu-footer">
                <button
                  onClick={() => {
                    handleLogout();
                    setMenuOpen(false);
                  }}
                  className="mobile-logout-button"
                >
                  <LogOut size={18} />
                  <span>{t('navbar.logout')}</span>
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <motion.main
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="app-main"
      >
        <div className="layout">
          <div className="content">
            <Outlet />
          </div>
        </div>
      </motion.main>
    </div>
  );
}
