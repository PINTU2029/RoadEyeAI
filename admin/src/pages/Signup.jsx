import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useTranslation } from '../hooks/useTranslation';
import { Shield, Lock, Mail, User, ShieldAlert } from 'lucide-react';
import { motion } from 'motion/react';

export default function Signup() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-black flex items-center justify-center relative overflow-hidden font-sans text-white">
      {/* Background */}
      <div className="absolute inset-0 z-0 opacity-30">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-blue-900/40 via-black to-black" />
        <div className="absolute top-0 left-0 w-full h-full bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(ellipse_60%_60%_at_50%_50%,#000_70%,transparent_100%)]" />
      </div>

      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="z-10 w-full max-w-md p-8 rounded-2xl bg-white/5 backdrop-blur-xl border border-white/10 shadow-2xl relative"
      >
        <div className="text-center mb-8">
          <ShieldAlert className="w-10 h-10 mx-auto text-emerald-400 mb-4" />
          <h2 className="text-xl font-bold tracking-widest text-emerald-400 uppercase">
            {t('signup.title')}
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="relative">
            <User className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
            <input 
              type="text" 
              placeholder={t('signup.name')}
              className="w-full bg-black/50 border border-gray-700 rounded-lg py-3 pl-10 pr-4 text-white focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 font-mono text-sm"
              required
            />
          </div>
          
          <div className="relative">
            <Mail className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
            <input 
              type="email" 
              placeholder={t('signup.email')}
              className="w-full bg-black/50 border border-gray-700 rounded-lg py-3 pl-10 pr-4 text-white focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 font-mono text-sm"
              required
            />
          </div>

          <div className="relative">
            <Lock className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
            <input 
              type="password" 
              placeholder={t('signup.password')}
              className="w-full bg-black/50 border border-gray-700 rounded-lg py-3 pl-10 pr-4 text-white focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 font-mono text-sm"
              required
            />
          </div>

          <div className="relative">
            <select 
              className="w-full bg-black/50 border border-gray-700 rounded-lg py-3 px-4 text-gray-300 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 font-mono text-sm appearance-none"
              required
              defaultValue=""
            >
              <option value="" disabled>{t('signup.role')}</option>
              <option value="citizen">{t('signup.roles.citizen')}</option>
              <option value="authority">{t('signup.roles.authority')}</option>
              <option value="admin">{t('signup.roles.admin')}</option>
            </select>
          </div>

          <button 
            type="submit" 
            className="w-full bg-emerald-600/80 hover:bg-emerald-500 text-white font-bold py-3 rounded-lg uppercase tracking-wider transition-all border border-emerald-500/50 shadow-[0_0_15px_rgba(16,185,129,0.3)]"
          >
            {t('signup.submit')}
          </button>
        </form>

        <div className="mt-6 text-center text-sm text-gray-400">
          {t('signup.hasAccount')} <Link to="/login" className="text-emerald-400 hover:text-emerald-300 transition-colors ml-1">{t('signup.login')}</Link>
        </div>
      </motion.div>
    </div>
  );
}
