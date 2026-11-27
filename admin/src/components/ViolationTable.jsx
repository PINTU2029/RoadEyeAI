import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Camera, AlertCircle, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from '../hooks/useTranslation';
import { adminReportsApi } from '../services/adminApiClient.js';


export default function ViolationTable() {
  const { t } = useTranslation();
  const [violations, setViolations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const token = localStorage.getItem('adminToken');
    adminReportsApi
      .listReviewReports(token)
      .then((data) => {
        const formattedViolations = (data?.data || []).map((report, index) => ({
          id: report.aiResult?.detectedPlate || `REPORT-${String(report.id).slice(-6)}`,
          time: new Date(report.eventTime).toLocaleTimeString(),
          type: report.aiResult?.violationType || 'Unknown',
          new: index === 0,
        }));
        setViolations(formattedViolations);
      })
      .catch(() => setViolations([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="bg-black/60 backdrop-blur-md border border-white/10 rounded-2xl p-6 flex flex-col min-h-112.5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-xl font-bold bg-clip-text text-transparent bg-linear-to-r from-red-400 to-purple-400 flex items-center gap-2">
          <Camera className="w-5 h-5 text-red-400" />
          {t('dashboard.sections.violations')}
        </h3>
        <Link to="/admin" className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1 transition-colors group">
          Manage All <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
        </Link>
      </div>

      <div className="flex-1 overflow-auto pr-2 custom-scrollbar">
        {loading ? (
          <div style={{ padding: "2rem", textAlign: "center" }}>
            <p className="muted font-mono text-xs text-gray-500 animate-pulse">FETCHING_LATEST_VIOLATIONS...</p>
          </div>
        ) : violations.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-gray-500">
            <AlertCircle className="w-6 h-6 mb-3 opacity-60" />
            <p className="text-xs font-mono uppercase tracking-widest">No ANPR violations yet</p>
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-800 text-gray-500 text-xs uppercase tracking-widest">
                <th className="pb-3 font-medium">Plate Number</th>
                <th className="pb-3 font-medium">Time</th>
                <th className="pb-3 font-medium">Violation</th>
                <th className="pb-3 font-medium text-right">Snap</th>
              </tr>
            </thead>
            <tbody>
              {violations.map((v, i) => (
                <motion.tr 
                  key={v.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className={`border-b border-gray-800/50 hover:bg-white/5 transition-colors ${v.new ? 'bg-red-500/5' : ''}`}
                >
                  <td className="py-3 px-1">
                    <div className="flex items-center gap-2">
                      {v.new && <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />}
                      <span className="font-mono text-gray-300 bg-gray-900 px-2 py-1 rounded border border-gray-700">{v.id}</span>
                    </div>
                  </td>
                  <td className="py-3 px-1 text-sm text-gray-500 font-mono">{v.time}</td>
                  <td className="py-3 px-1">
                    <span className="text-xs px-2 py-1 rounded-full bg-orange-500/10 text-orange-400 border border-orange-500/20">
                      {v.type}
                    </span>
                  </td>
                  <td className="py-3 px-1 text-right">
                    <button className="p-1.5 bg-gray-800 hover:bg-gray-700 rounded text-gray-400 transition-colors">
                      <Camera className="w-4 h-4" />
                    </button>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

