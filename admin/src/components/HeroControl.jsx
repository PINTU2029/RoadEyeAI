import React from 'react';
import { motion } from 'motion/react';
import { Cpu, Activity, Database, Globe } from 'lucide-react';
import { useTranslation } from '../hooks/useTranslation';
import { useTraffic } from '../TrafficContext';

export default function HeroControl() {
  const { t } = useTranslation();
  const { telemetry, source } = useTraffic();

  const stats = [
    { 
      label: t('dashboard.stats.vehicleCount'), 
      value: telemetry?.vehicleCounts?.total ?? 0, 
      icon: <Activity className="w-4 h-4" />, 
      color: 'text-blue-400', 
      bg: 'bg-blue-400/10' 
    },
    { 
      label: t('dashboard.stats.aiConfidence'), 
      value: '98.2%', 
      icon: <Cpu className="w-4 h-4" />, 
      color: 'text-emerald-400', 
      bg: 'bg-emerald-400/10' 
    },
    { 
      label: t('dashboard.stats.activeSource'), 
      value: source?.type || 'Not Selected', 
      icon: <Database className="w-4 h-4" />, 
      color: 'text-purple-400', 
      bg: 'bg-purple-400/10' 
    },
    { 
      label: t('dashboard.stats.uptime'), 
      value: '24/7 LIVE', 
      icon: <Globe className="w-4 h-4" />, 
      color: 'text-orange-400', 
      bg: 'bg-orange-400/10' 
    },
  ];

  return (
    <div className="px-6 pt-8 relative z-10">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8 mb-12">
        <div className="max-w-2xl">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-2 mb-4"
          >
            <span className="h-[1px] w-8 bg-blue-500"></span>
            <span className="text-blue-400 text-xs font-bold tracking-[0.3em] uppercase">{t('dashboard.hero.systemStatus')}</span>
          </motion.div>
          
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-5xl lg:text-7xl font-black mb-6 tracking-tight leading-none"
          >
            {t('dashboard.hero.titlePart1')} <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-500 via-emerald-400 to-blue-500 bg-[length:200%_auto] animate-gradient">{t('dashboard.hero.titlePart2')}</span><br/>
            {t('dashboard.hero.titlePart3')}
          </motion.h1>
          
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-gray-400 text-lg lg:text-xl leading-relaxed max-w-xl"
          >
            {t('dashboard.hero.description')}
          </motion.p>
        </div>

        <div className="grid grid-cols-2 gap-4 w-full lg:w-auto">
          {stats.map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.3 + (i * 0.1) }}
              className="bg-white/5 backdrop-blur-md border border-white/10 p-4 rounded-2xl flex flex-col gap-3 hover:bg-white/10 transition-colors group cursor-default"
            >
              <div className={`${stat.bg} ${stat.color} p-2 rounded-lg w-fit group-hover:scale-110 transition-transform`}>
                {stat.icon}
              </div>
              <div>
                <div className="text-gray-500 text-[10px] font-bold uppercase tracking-widest">{stat.label}</div>
                <div className="text-xl font-bold font-mono">{stat.value}</div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
