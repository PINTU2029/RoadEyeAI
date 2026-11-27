import React from 'react';
import { motion } from 'motion/react';
import { Focus, Trash2 } from 'lucide-react';
import { useTranslation } from '../hooks/useTranslation';
import { useTraffic } from '../TrafficContext';

export default function LiveMonitoring() {
  const { t } = useTranslation();
  const { telemetry, clearTelemetry } = useTraffic();
  const rawAccidentCount =
    telemetry?.accidentCandidateCount ?? telemetry?.accidentCount ?? telemetry?.accidents?.length ?? 0;
  const accidentCount = telemetry?.accidentConfirmed ? rawAccidentCount : 0;

  return (
    <div className="bg-black/60 backdrop-blur-md border border-white/10 rounded-2xl p-6 relative overflow-hidden group">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-xl font-bold bg-clip-text text-transparent bg-linear-to-r from-blue-400 to-emerald-400 flex items-center gap-2">
          <Focus className="w-5 h-5 text-blue-400" />
          {t('dashboard.sections.live')}
        </h3>
        <div className="flex items-center gap-4">
          {telemetry && (
            <button 
              onClick={clearTelemetry}
              className="p-1.5 bg-white/5 hover:bg-red-500/10 text-gray-500 hover:text-red-400 border border-white/10 hover:border-red-500/30 rounded-lg transition-all active:scale-95 group/btn"
              title="Clear Feed"
            >
              <Trash2 className="w-4 h-4 group-hover/btn:scale-110 transition-transform" />
            </button>
          )}
          <div className="flex items-center gap-2">
            <span className="relative flex h-3 w-3">
              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${telemetry ? 'bg-red-400' : 'bg-gray-400'} opacity-75`}></span>
              <span className={`relative inline-flex rounded-full h-3 w-3 ${telemetry ? 'bg-red-500' : 'bg-gray-500'}`}></span>
            </span>
            <span className={`${telemetry ? 'text-red-400' : 'text-gray-400'} text-sm font-mono tracking-widest font-bold`}>
              {telemetry ? 'LIVE REC' : 'OFFLINE'}
            </span>
          </div>
        </div>
      </div>

      <div className="relative aspect-video bg-gray-900 rounded-xl overflow-hidden border border-gray-800 flex items-center justify-center">
        {telemetry?.frame ? (
          <img 
            src={`data:image/jpeg;base64,${telemetry.frame}`} 
            alt="Live Traffic Feed" 
            className="w-full h-full object-contain"
          />
        ) : (
          <div className="flex flex-col items-center gap-4 text-gray-500">
            <div className="w-12 h-12 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin"></div>
            <p className="font-mono text-sm tracking-widest uppercase">Awaiting AI Stream...</p>
          </div>
        )}
        
        {/* Overlay Grid */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(0,255,255,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(0,255,255,0.05)_1px,transparent_1px)] bg-size-[20px_20px] pointer-events-none" />
        
        {/* FPS & Metadata Overlay */}
        {telemetry && (
          <div className="absolute bottom-4 left-4 flex gap-3">
            <div className="bg-black/80 backdrop-blur px-3 py-1 rounded-lg border border-white/10 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="text-[10px] font-mono font-bold text-emerald-400">{telemetry.fps || 0} FPS</span>
            </div>
            {telemetry.violations > 0 && (
              <div className="bg-red-500/20 backdrop-blur px-3 py-1 rounded-lg border border-red-500/30 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-ping"></span>
                <span className="text-[10px] font-mono font-bold text-red-400">VIOLATIONS: {telemetry.violations}</span>
              </div>
            )}
            <div className="bg-black/80 backdrop-blur px-3 py-1 rounded-lg border border-white/10 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-fuchsia-400 animate-ping"></span>
              <span className="text-[10px] font-mono font-bold text-fuchsia-300">ACCIDENTS: {accidentCount}</span>
            </div>
            <div className="bg-black/80 backdrop-blur px-3 py-1 rounded-lg border border-white/10">
              <span className="text-[10px] font-mono font-bold text-blue-400">
                {telemetry.timestamp ? new Date(telemetry.timestamp).toLocaleTimeString() : '--:--:--'}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
