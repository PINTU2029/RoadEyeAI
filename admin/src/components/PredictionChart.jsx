import React, { useMemo } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { BrainCircuit } from 'lucide-react';
import { useTranslation } from '../hooks/useTranslation';
import { useTraffic } from '../TrafficContext';

export default function PredictionChart() {
  const { t } = useTranslation();
  const { history } = useTraffic();

  const chartData = useMemo(() => {
    if (!history || history.length === 0) return [];

    // Map historical data
    const mapped = history.map((item) => {
      const date = new Date(item.timestamp);
      return {
        time: date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        actual: item.vehicleCounts?.total || 0,
        predicted: Math.round(item.prediction) || null,
      };
    });

    // Add future predictions if possible
    // For now, we just show the history which includes the model's prediction for each point
    return mapped;
  }, [history]);

  return (
    <div className="bg-black/60 backdrop-blur-md border border-white/10 rounded-2xl p-6 h-full flex flex-col">
      <div className="flex justify-between items-start mb-6">
        <h3 className="text-xl font-bold bg-clip-text text-transparent bg-linear-to-r from-blue-400 to-indigo-400 flex items-center gap-2">
          <BrainCircuit className="w-5 h-5 text-indigo-400" />
          {t('dashboard.sections.prediction')}
        </h3>
        <div className="bg-indigo-500/20 border border-indigo-500/30 px-2 py-1 rounded text-xs text-indigo-300 font-mono flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></span>
          AI MODEL ACTIVE
        </div>
      </div>

      <div className="flex-1 min-h-50">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="colorActual" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
              </linearGradient>
              <linearGradient id="colorPredicted" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
            <XAxis dataKey="time" stroke="#666" tick={{fill: '#666', fontSize: 10}} tickLine={false} axisLine={false} />
            <YAxis stroke="#666" tick={{fill: '#666', fontSize: 12}} tickLine={false} axisLine={false} />
            <Tooltip 
              contentStyle={{ backgroundColor: 'rgba(0,0,0,0.8)', border: '1px solid #333', borderRadius: '8px' }}
              itemStyle={{ color: '#fff' }}
            />
            <Area type="monotone" dataKey="actual" stroke="#3b82f6" strokeWidth={2} fillOpacity={1} fill="url(#colorActual)" isAnimationActive={false} />
            <Area type="monotone" dataKey="predicted" stroke="#8b5cf6" strokeWidth={2} strokeDasharray="5 5" fillOpacity={1} fill="url(#colorPredicted)" isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      
      <div className="mt-4 flex gap-4 text-xs font-mono text-gray-400 justify-center">
        <div className="flex items-center gap-1"><div className="w-3 h-1 bg-blue-500 rounded"></div> Actual</div>
        <div className="flex items-center gap-1"><div className="w-3 h-1 bg-indigo-500 rounded border border-indigo-400 border-dashed"></div> Predicted</div>
      </div>
    </div>
  );
}
