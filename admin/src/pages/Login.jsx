import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { useTranslation } from '../hooks/useTranslation';
import { Shield, Lock, Mail, AlertCircle } from 'lucide-react';
import { adminAuthApi } from '../services/adminApiClient';

export default function Login() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      const response = await adminAuthApi.login(email, password);
      if (response?.data?.accessToken) {
        localStorage.setItem('adminToken', response.data.accessToken);
        localStorage.setItem('adminUser', JSON.stringify(response.data.user));
        navigate('/dashboard');
      } else {
        setError('Login failed. Please try again.');
      }
    } catch (err) {
      setError(err.message || 'Invalid credentials or server error.');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = () => {
    setEmail('admin@example.com'); // Updated to match seedDemoUsers in server
    setPassword('AdminPass@123'); // Updated to match seedDemoUsers in server
  };

  return (
    <div className="min-h-screen bg-black flex items-center justify-center relative overflow-hidden font-sans text-white">
      {/* Cinematic Background - Simulated Traffic Blur */}
      <div className="absolute inset-0 z-0 opacity-40">
        <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-black z-10" />
        <div className="w-full h-full bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-blue-900/20 via-black to-black"></div>
        {/* Abstract moving lights simulating traffic */}
        <motion.div
           animate={{ x: [0, 1000], opacity: [0, 1, 0] }}
           transition={{ repeat: Infinity, duration: 3, ease: "linear" }}
           className="absolute top-1/4 h-1 w-32 bg-red-500 blur-sm rounded-full"
        />
        <motion.div
           animate={{ x: [1000, 0], opacity: [0, 1, 0] }}
           transition={{ repeat: Infinity, duration: 4, ease: "linear", delay: 1 }}
           className="absolute top-1/3 h-1 w-24 bg-green-400 blur-sm rounded-full"
        />
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="z-10 w-full max-w-md p-8 rounded-2xl bg-white/5 backdrop-blur-xl border border-white/10 shadow-[0_0_50px_rgba(0,120,255,0.1)] relative"
      >
        <div className="absolute -top-10 -left-10 w-32 h-32 bg-blue-500/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-10 -right-10 w-32 h-32 bg-emerald-500/20 rounded-full blur-3xl" />
        
        <div className="text-center mb-8">
          <Shield className="w-12 h-12 mx-auto text-blue-400 mb-4" />
          <h2 className="text-2xl font-bold tracking-widest uppercase text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-emerald-400">
            {t('login.title')}
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 flex items-center gap-3 text-red-400 text-sm"
            >
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              {error}
            </motion.div>
          )}

          <div className="space-y-2">
            <div className="relative">
              <Mail className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
              <input 
                type="email" 
                placeholder={t('login.email')}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-black/50 border border-gray-700 rounded-lg py-3 pl-10 pr-4 text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-mono text-sm"
                required
              />
            </div>
          </div>
          <div className="space-y-2">
            <div className="relative">
              <Lock className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
              <input 
                type="password" 
                placeholder={t('login.password')}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-black/50 border border-gray-700 rounded-lg py-3 pl-10 pr-4 text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-mono text-sm"
                required
              />
            </div>
          </div>

          <button 
            type="submit" 
            disabled={loading}
            className="w-full bg-gradient-to-r from-blue-600 to-emerald-600 hover:from-blue-500 hover:to-emerald-500 text-white font-bold py-3 rounded-lg uppercase tracking-wider transition-all shadow-[0_0_20px_rgba(0,120,255,0.3)] disabled:opacity-50"
          >
            {loading ? <span className="animate-pulse">Authenticating...</span> : t('login.submit')}
          </button>
        </form>

        {/* Demo Credentials Section */}
        <div className="mt-8 p-4 bg-white/5 border border-white/10 rounded-xl relative group overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-blue-500/50" />
          <div className="flex justify-between items-center mb-2">
            <span className="text-[10px] font-bold text-blue-400 uppercase tracking-widest">Demo Access</span>
            <button 
              onClick={fillDemo}
              className="text-[10px] bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 px-2 py-1 rounded border border-blue-500/30 transition-all active:scale-95"
            >
              Auto Fill
            </button>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-[10px] text-gray-500 uppercase font-mono mb-1">Email</p>
              <p className="text-xs font-mono text-gray-300">admin@example.com</p>
            </div>
            <div>
              <p className="text-[10px] text-gray-500 uppercase font-mono mb-1">Password</p>
              <p className="text-xs font-mono text-gray-300">AdminPass@123</p>
            </div>
          </div>
        </div>

        <div className="mt-6 text-center text-sm text-gray-400">
          {t('login.noAccount')} <Link to="/signup" className="text-blue-400 hover:text-blue-300 transition-colors ml-1">{t('login.requestAccess')}</Link>
        </div>
      </motion.div>
    </div>
  );
}

