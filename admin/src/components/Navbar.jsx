import React from 'react';
import { motion } from 'motion/react';
import { useTranslation } from '../hooks/useTranslation';
import { Globe, LogOut, Settings } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

export default function Navbar() {
  const { t, lang, setLang } = useTranslation();
  const navigate = useNavigate();

  const handleLogout = () => {
    navigate('/login');
  };

  return (
    <motion.nav 
      initial={{ y: -50, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="fixed top-0 w-full z-50 bg-black/40 backdrop-blur-md border-b border-white/10 px-6 py-4 flex justify-between items-center"
    >
      <div className="flex items-center gap-4">
        <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-500 to-emerald-500 flex items-center justify-center animate-pulse shadow-[0_0_15px_rgba(16,185,129,0.5)]">
          <span className="font-bold text-white tracking-widest text-lg">AI</span>
        </div>
        <div className="hidden sm:block">
          <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400">
            {t('dashboard.title')}
          </h1>
          <p className="text-xs text-blue-400 font-mono tracking-widest">{t('dashboard.subtitle')}</p>
        </div>
      </div>

      <div className="flex items-center gap-6">
        <div className="hidden md:flex items-center gap-4 mr-4">
          <Link to="/dashboard" className="text-sm font-medium text-gray-400 hover:text-white transition-colors">Dashboard</Link>
          <Link to="/admin" className="text-sm font-medium text-gray-400 hover:text-white transition-colors flex items-center gap-1">
            Reports <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
          </Link>
        </div>

        <div className="flex items-center gap-2 bg-white/5 rounded-full px-3 py-1 border border-white/10">

          <Globe className="w-4 h-4 text-gray-400" />
          <select 
            value={lang}
            onChange={(e) => setLang(e.target.value)}
            className="bg-transparent text-sm text-white focus:outline-none cursor-pointer appearance-none uppercase"
          >
            <option value="en" className="bg-black">EN</option>
            <option value="hi" className="bg-black">HI</option>
            <option value="mr" className="bg-black">MR</option>
          </select>
        </div>

        <Link to="/admin" className="p-2 text-gray-400 hover:text-white transition-colors" title={t('dashboard.nav.admin')}>
          <Settings className="w-5 h-5" />
        </Link>
        <button onClick={handleLogout} className="p-2 text-red-400 hover:text-red-300 transition-colors" title={t('dashboard.nav.logout')}>
          <LogOut className="w-5 h-5" />
        </button>
      </div>
    </motion.nav>
  );
}
