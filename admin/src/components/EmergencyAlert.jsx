import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AlertTriangle, Bell, ShieldAlert } from 'lucide-react';
import { useTranslation } from '../hooks/useTranslation';
import { useTraffic } from '../TrafficContext';

export default function EmergencyAlert() {
  const { t } = useTranslation();
  const { alerts, clearAlerts } = useTraffic();

  return (
    <div className="bg-black/60 backdrop-blur-md border border-white/10 rounded-2xl p-6 relative overflow-hidden group">
      {/* Background Warning Glow */}
      <div className={`absolute -top-24 -right-24 w-48 h-48 rounded-full blur-[80px] transition-colors duration-500 ${
        alerts.length > 0 ? 'bg-red-500/20' : 'bg-blue-500/10'
      }`} />

      <div className="flex justify-between items-center mb-6">
        <h3 className="text-xl font-bold bg-clip-text text-transparent bg-linear-to-r from-red-400 to-orange-400 flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-red-400" />
          {t('dashboard.sections.emergency')}
        </h3>
        <div className="bg-white/5 p-2 rounded-lg border border-white/10">
          <Bell className={`w-4 h-4 text-gray-400 ${alerts.length > 0 ? 'animate-bounce text-red-400' : ''}`} />
        </div>
      </div>

      <div className="space-y-4 max-h-75 overflow-y-auto custom-scrollbar pr-2">
        <AnimatePresence mode="popLayout">
          {alerts.length === 0 ? (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center justify-center py-8 text-gray-500 gap-3"
            >
              <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center">
                <ShieldAlert className="w-6 h-6 opacity-20" />
              </div>
              <p className="text-sm font-mono tracking-widest uppercase opacity-40">No Active Alerts</p>
            </motion.div>
          ) : (
            alerts.map((alert, index) => {
              const severityText = String(alert.severity || '').trim();
              const normalizedSeverity = severityText.toLowerCase();
              const isCritical =
                normalizedSeverity === 'critical' ||
                normalizedSeverity === 'high' ||
                alert.type === 'ACCIDENT';
              const badgeLabel = severityText ? severityText.toUpperCase() : 'INFO';
              return (
                <motion.div
                key={`${alert.type}-${index}`}
                initial={{ x: 50, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: -50, opacity: 0 }}
                className={`p-4 rounded-xl border flex gap-4 transition-all hover:scale-[1.02] ${
                  isCritical 
                    ? 'bg-red-500/10 border-red-500/30' 
                    : 'bg-orange-500/10 border-orange-500/30'
                }`}
              >
                <div className={`mt-1 p-2 rounded-lg h-fit ${
                  isCritical ? 'bg-red-500/20' : 'bg-orange-500/20'
                }`}>
                  <AlertTriangle className={`w-4 h-4 ${
                    isCritical ? 'text-red-400' : 'text-orange-400'
                  }`} />
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-bold text-sm tracking-wide">{alert.type}</span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
                      isCritical ? 'bg-red-500 text-white' : 'bg-orange-500 text-black'
                    }`}>
                      {badgeLabel}
                    </span>
                  </div>
                  <p className="text-sm text-gray-400 leading-relaxed">
                    {alert.message}
                  </p>
                  <p className="text-[10px] text-gray-600 mt-2 font-mono">
                    {new Date().toLocaleTimeString()}
                  </p>
                </div>
              </motion.div>
              );
            })
          )}
        </AnimatePresence>
      </div>

      {alerts.length > 0 && (
        <button
          className="w-full mt-6 py-3 rounded-xl bg-white/5 border border-white/10 text-sm font-bold hover:bg-white/10 transition-all active:scale-95"
          onClick={clearAlerts}
          type="button"
        >
          Clear All Notifications
        </button>
      )}
    </div>
  );
}
