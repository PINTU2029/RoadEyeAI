import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Settings2, Users, Database, Shield, FileText, Sliders, Circle, CircleDot } from 'lucide-react';
import { useTranslation } from '../hooks/useTranslation';
import ReportReviewPanel from '../components/ReportReviewPanel';
import ModelSettingsPanel from '../components/ModelSettingsPanel';
import { adminControlApi } from '../services/adminApiClient';

export default function AdminPanel() {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState('reports'); // Default to reports as requested
  const [signalState, setSignalState] = useState('RED');
  const [savingSignal, setSavingSignal] = useState(false);

  useEffect(() => {
    let alive = true;

    adminControlApi
      .getControl()
      .then((data) => {
        if (!alive) return;
        if (typeof data?.signalState === 'string') {
          setSignalState(data.signalState.toUpperCase() === 'GREEN' ? 'GREEN' : 'RED');
        }
      })
      .catch(() => {});

    return () => {
      alive = false;
    };
  }, []);

  const isRed = signalState === 'RED';
  const signalLabel = useMemo(() => `SIGNAL : ${signalState}`, [signalState]);

  const handleSignalToggle = async () => {
    const nextState = isRed ? 'GREEN' : 'RED';
    setSignalState(nextState);
    setSavingSignal(true);
    try {
      await adminControlApi.updateControl({ signalState: nextState });
    } catch (_error) {
      setSignalState(isRed ? 'RED' : 'GREEN');
    } finally {
      setSavingSignal(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white font-sans p-6 relative">
      {/* Background Gradient */}
      <div className="absolute top-0 right-0 w-125 h-125 bg-blue-900/10 rounded-full blur-[100px] pointer-events-none" />

      <header className="flex items-center justify-between mb-10 border-b border-gray-800 pb-6 relative z-10">
        <div className="flex items-center gap-4">
          <Link to="/dashboard" className="p-2 hover:bg-white/5 border border-transparent hover:border-gray-700 rounded-lg transition-colors">
            <ArrowLeft className="w-5 h-5 text-gray-400" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold font-mono text-transparent bg-clip-text bg-linear-to-r from-blue-400 to-emerald-400">ADMINISTRATOR_ROOT</h1>
            <p className="text-sm text-gray-500">System configuration and detailed analytics</p>
          </div>
        </div>
        <div className="flex items-center gap-3 bg-red-900/20 text-red-400 px-3 py-1.5 rounded border border-red-500/30 text-sm font-mono tracking-widest uppercase">
          <Shield className="w-4 h-4" /> Root Access
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 relative z-10">
        
        {/* Sidebar Nav */}
        <div className="space-y-2">
          <NavItem 
            icon={FileText} 
            label="Citizen Reports" 
            active={activeTab === 'reports'} 
            onClick={() => setActiveTab('reports')} 
          />
          <NavItem 
            icon={Settings2} 
            label="Signal Config" 
            active={activeTab === 'signals'} 
            onClick={() => setActiveTab('signals')} 
          />
          <NavItem 
            icon={Database} 
            label="System Logs" 
            active={activeTab === 'logs'} 
            onClick={() => setActiveTab('logs')} 
          />
          <NavItem 
            icon={Users} 
            label="User Management" 
            active={activeTab === 'users'} 
            onClick={() => setActiveTab('users')} 
          />
          <NavItem 
            icon={Sliders} 
            label="Model Settings" 
            active={activeTab === 'settings'} 
            onClick={() => setActiveTab('settings')} 
          />
        </div>

        {/* Main Content Area */}
        <div className="md:col-span-3 space-y-6">
          {activeTab === 'reports' ? (
            <ReportReviewPanel />
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
                  <div className="text-gray-500 text-sm mb-2 uppercase tracking-wider font-mono">Total Vehicles Today</div>
                  <div className="text-3xl font-bold font-mono">142,854</div>
                </div>
                <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
                  <div className="text-gray-500 text-sm mb-2 uppercase tracking-wider font-mono">Total Violations</div>
                  <div className="text-3xl font-bold font-mono text-red-400">842</div>
                </div>
                <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
                  <div className="text-gray-500 text-sm mb-2 uppercase tracking-wider font-mono">Emergency Events</div>
                  <div className="text-3xl font-bold font-mono text-orange-400">12</div>
                </div>
              </div>

              {activeTab === 'signals' && (
                <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
                  <h3 className="text-lg font-bold mb-4 font-mono">Manual Signal Override</h3>
                  <div className="bg-black border border-gray-800 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                      <div className="text-sm font-mono text-gray-300">Global signal override</div>
                      <div className={`mt-2 text-lg font-bold font-mono ${isRed ? 'text-red-400' : 'text-green-400'}`}>
                        {signalLabel}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleSignalToggle}
                      disabled={savingSignal}
                      className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold uppercase tracking-widest transition-all ${
                        isRed
                          ? 'border-green-500/40 bg-green-500/10 text-green-300 hover:bg-green-500/20'
                          : 'border-red-500/40 bg-red-500/10 text-red-300 hover:bg-red-500/20'
                      } ${savingSignal ? 'opacity-60 cursor-wait' : ''}`}
                    >
                      {isRed ? <Circle className="h-4 w-4" /> : <CircleDot className="h-4 w-4" />}
                      {isRed ? 'Switch to GREEN' : 'Switch to RED'}
                    </button>
                  </div>
                </div>
              )}

              {activeTab === 'settings' && (
                <ModelSettingsPanel />
              )}

              {(activeTab === 'logs' || activeTab === 'users') && (
                <div className="bg-gray-900 border border-gray-800 rounded-xl p-20 flex flex-col items-center justify-center">
                  <div className="w-16 h-16 bg-gray-800 rounded-full flex items-center justify-center mb-4">
                    <Shield className="w-8 h-8 text-gray-600" />
                  </div>
                  <h3 className="text-xl font-bold font-mono">ACCESS_RESTRICTED</h3>
                  <p className="text-gray-500 text-sm mt-2">This module is currently under maintenance or requires higher clearance.</p>
                </div>
              )}
            </>
          )}
        </div>

      </div>
    </div>
  );
}

function NavItem({ icon: Icon, label, active, onClick }) {
  return (
    <button 
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm transition-colors ${active ? 'bg-blue-600 border border-blue-500 text-white shadow-[0_0_15px_rgba(37,99,235,0.3)]' : 'hover:bg-white/5 text-gray-400 border border-transparent hover:border-gray-800'}`}
    >
      <Icon className="w-5 h-5" />
      {label}
    </button>
  );
}

