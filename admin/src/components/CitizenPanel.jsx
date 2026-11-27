import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Smartphone, AlertTriangle, Send } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from '../hooks/useTranslation';
import { adminReportsApi } from '../services/adminApiClient.js';

const mockReports = [
  { id: 1, type: 'Traffic Jam', location: 'Main Street', time: '2m ago' },
  { id: 2, type: 'Accident', location: 'Highway 54', time: '15m ago' },
];

export default function CitizenPanel() {
  const { t } = useTranslation();
  const [showForm, setShowForm] = useState(false);
  const [reports, setReports] = useState(mockReports);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    const token = localStorage.getItem('adminToken');
    adminReportsApi
      .listReviewReports(token, 'QUEUED')
      .then((data) => {
        if (data?.data && data.data.length > 0) {
          const formattedReports = data.data.slice(0, 5).map((report, index) => ({
            id: String(report.id).slice(-6),
            type: report.aiResult?.violationType || 'Report',
            location: `(${report.location.latitude.toFixed(2)}, ${report.location.longitude.toFixed(2)})`,
            time: `${Math.floor((Date.now() - new Date(report.createdAt)) / 60000)}m ago`,
          }));
          setReports(formattedReports);
        } else {
          setReports(mockReports);
        }
      })
      .catch(() => setReports(mockReports))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="bg-black/60 backdrop-blur-md border border-white/10 rounded-2xl p-6 h-full flex flex-col">
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-xl font-bold text-transparent bg-clip-text bg-linear-to-r from-purple-400 to-pink-400 flex items-center gap-2">
          <Smartphone className="w-5 h-5 text-purple-400" />
          {t('dashboard.sections.citizen')}
        </h3>
        <div className="flex items-center gap-3">
          <Link to="/admin" className="text-xs text-gray-500 hover:text-white transition-colors">
            View All
          </Link>
          <button 
            onClick={() => setShowForm(!showForm)}
            className="bg-purple-600/20 hover:bg-purple-600/40 border border-purple-500/30 text-purple-300 text-sm px-3 py-1.5 rounded transition-colors"
          >
            Report Issue
          </button>
        </div>
      </div>

      <div className="flex-1 relative">
        <AnimatePresence mode="wait">
          {showForm ? (
            <motion.form 
              key="form"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="space-y-3"
              onSubmit={(e) => { e.preventDefault(); setShowForm(false); }}
            >
              <select className="w-full bg-black/50 border border-gray-700 rounded py-2 px-3 text-sm text-white focus:border-purple-500 outline-none">
                <option>Accident</option>
                <option>Traffic Jam</option>
                <option>Road Hazard</option>
              </select>
              <input type="text" placeholder="Location" className="w-full bg-black/50 border border-gray-700 rounded py-2 px-3 text-sm text-white focus:border-purple-500 outline-none" required />
              <button type="submit" className="w-full bg-purple-600 text-white rounded py-2 text-sm font-semibold flex items-center justify-center gap-2 hover:bg-purple-500 transition-colors">
                <Send className="w-4 h-4" /> Submit Report
              </button>
            </motion.form>
          ) : (
            <motion.div 
              key="list"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-3 overflow-auto pr-2 custom-scrollbar max-h-40"
            >
              {loading ? (
                <div style={{ padding: "2rem", textAlign: "center" }}>
                  <p className="text-gray-400 text-xs">Loading reports...</p>
                </div>
              ) : (
                reports.map(report => (
                  <div key={report.id} className="bg-white/5 border border-white/5 p-3 rounded-lg flex items-start gap-3">
                    <div className="p-2 bg-orange-500/20 rounded-full text-orange-400">
                      <AlertTriangle className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-gray-200 text-sm font-semibold">{report.type}</div>
                      <div className="text-gray-500 text-xs font-mono">{report.location} • {report.time}</div>
                    </div>
                  </div>
                ))
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
