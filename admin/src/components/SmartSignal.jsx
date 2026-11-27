import React from 'react';
import { motion } from 'motion/react';
import { TrafficCone } from 'lucide-react';
import { useTranslation } from '../hooks/useTranslation';
import { useTraffic } from '../TrafficContext';

const SignalLight = ({ active, color }) => {
  const colorMap = {
    red: { bg: 'bg-red-500', border: 'border-red-400', shadow: 'shadow-red-500/50' },
    yellow: { bg: 'bg-yellow-500', border: 'border-yellow-400', shadow: 'shadow-yellow-500/50' },
    green: { bg: 'bg-green-500', border: 'border-green-400', shadow: 'shadow-green-500/50' },
  };
  const colors = colorMap[color];
  return (
    <div className={`w-10 h-10 rounded-full border-2 transition-all duration-300 ${
      active 
        ? `${colors.bg} ${colors.border} shadow-[0_0_20px_rgba(255,255,255,0.5)] ${colors.shadow}` 
        : 'bg-gray-800 border-gray-700 opacity-30 text-transparent'
    }`} />
  );
};

export default function SmartSignal() {
  const { t } = useTranslation();
  const { telemetry } = useTraffic();

  const decision = telemetry?.signalDecision;
  const activeSignal = decision?.activeSignal || 'red';
  const timer = decision?.greenSeconds || 0;
  const reason = decision?.reason || 'System Initializing';
  const signalState = telemetry?.signalState || decision?.activeSignal?.toUpperCase() || 'RED';

  return (
    <div className="bg-black/60 backdrop-blur-md border border-white/10 rounded-2xl p-6 h-full flex flex-col">
      <div className="flex justify-between items-start mb-6">
        <h3 className="text-xl font-bold bg-clip-text text-transparent bg-linear-to-r from-emerald-400 to-teal-400 flex items-center gap-2">
          <TrafficCone className="w-5 h-5 text-emerald-400" />
          {t('dashboard.sections.smartSignal')}
        </h3>
        {decision?.emergencyOverride && (
          <span className="bg-red-500/20 text-red-500 text-[10px] font-bold px-2 py-1 rounded border border-red-500/50 animate-pulse">
            EMERGENCY OVERRIDE
          </span>
        )}
      </div>

      <div className="flex-1 flex items-center justify-center gap-12">
        <div className="bg-gray-900 border border-gray-700 p-4 rounded-3xl flex flex-col gap-4 shadow-[0_0_30px_rgba(0,0,0,0.5)]">
          <SignalLight active={signalState.toUpperCase() === 'RED'} color="red" />
          <SignalLight active={activeSignal === 'yellow'} color="yellow" />
          <SignalLight active={signalState.toUpperCase() === 'GREEN'} color="green" />
        </div>

        <div className="flex flex-col items-center">
          <div className="text-gray-400 text-sm mb-2 font-mono uppercase tracking-widest">Time Remaining</div>
          <div className={`text-6xl font-bold font-mono ${
             signalState.toUpperCase() === 'RED' ? 'text-red-500' : 'text-green-500'
          }`}>
            {timer.toString().padStart(2, '0')}
          </div>
          
          <div className="mt-4 text-center">
            <p className="text-xs text-gray-500 font-mono uppercase tracking-tighter">AI Reason</p>
            <p className="text-sm text-emerald-400 font-medium">{reason}</p>
          </div>

          {/* Animated Flow Arrow */}
          <div className="mt-8 relative h-16 w-32 border-b-4 border-dashed border-gray-600 flex items-end justify-center pb-2">
             <motion.div 
               animate={activeSignal === 'green' ? { x: [-40, 40], opacity: [0, 1, 0] } : {}}
               transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
               className={`w-6 h-6 rounded-full ${activeSignal === 'green' ? 'bg-green-500 shadow-[0_0_10px_#22c55e]' : 'bg-transparent'}`}
             />
             <motion.div 
               animate={activeSignal === 'green' ? { x: [-40, 40], opacity: [0, 1, 0] } : {}}
               transition={{ repeat: Infinity, duration: 1.5, ease: "linear", delay: 0.5 }}
               className={`absolute bottom-2 w-6 h-6 rounded-full ${activeSignal === 'green' ? 'bg-green-500 shadow-[0_0_10px_#22c55e]' : 'bg-transparent'}`}
             />
          </div>
        </div>
      </div>
    </div>
  );
}
