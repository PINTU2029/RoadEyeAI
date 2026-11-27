import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  Eye, 
  FileText, 
  MapPin, 
  Clock, 
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Loader2,
  Filter,
  Check,
  X
} from 'lucide-react';
import { adminReportsApi } from '../services/adminApiClient';

export default function ReportReviewPanel() {
  const [reports, setReports] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('ALL');
  const [selectedReport, setSelectedReport] = useState(null);
  const [actionReason, setActionReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => {
    fetchReports();
    fetchStats();
    
    // Auto-refresh stats every 30 seconds to catch new reports
    const interval = setInterval(() => {
      fetchStats();
      if (filter === 'ALL' || filter === 'QUEUED' || filter === 'PROCESSING') {
        fetchReports();
      }
    }, 30000);
    
    return () => clearInterval(interval);
  }, [filter]);

  const fetchStats = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      const response = await adminReportsApi.getStats(token);
      setStats(response?.data || {});
    } catch (error) {
      console.error("Failed to fetch stats:", error);
    }
  };

  const fetchReports = async () => {
    setLoading(true);
    setError('');
    try {
      const token = localStorage.getItem('adminToken');
      const response = await adminReportsApi.listReviewReports(token, filter);
      setReports(response?.data || []);
    } catch (error) {
      setError(error.message || 'Failed to fetch reports');
      setReports([]);
      console.error("Failed to fetch reports:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDecision = async (reportId, decision) => {
    setActionLoading(true);
    try {
      const token = localStorage.getItem('adminToken');
      await adminReportsApi.makeDecision(reportId, decision, actionReason || `Manual ${decision.toLowerCase()} by admin`, token);
      // Refresh list
      fetchReports();
      setSelectedReport(null);
      setActionReason('');
    } catch (error) {
      console.error(`Failed to ${decision} report:`, error);
      alert(`Failed to ${decision} report. Please try again.`);
    } finally {
      setActionLoading(false);
    }
  };


  const getStatusColor = (status) => {
    switch (status) {
      case 'ACCEPT': return 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20';
      case 'REJECT': return 'text-red-400 bg-red-400/10 border-red-400/20';
      case 'NEEDS_REVIEW': return 'text-yellow-400 bg-yellow-400/10 border-yellow-400/20';
      case 'PROCESSING': return 'text-blue-400 bg-blue-400/10 border-blue-400/20';
      default: return 'text-gray-400 bg-gray-400/10 border-gray-400/20';
    }
  };

  const resolveReportMedia = (report) => {
    const rawUrl = report?.mediaUrl || '';
    const isVideo = Boolean(rawUrl && rawUrl.match(/\.(mp4|mov|avi|mkv)$/i));
    const url = report?.annotatedMediaUrl || rawUrl;
    return { url, isVideo };
  };

  const renderAiOverlay = (report, size = 'sm') => {
    const confidence = Number(report?.aiResult?.confidence || 0);
    const hasOverlay = report?.aiResult?.violationType || report?.aiResult?.detectedPlate || confidence > 0;
    if (!hasOverlay) return null;

    const labelClass = size === 'lg' ? 'text-[11px]' : 'text-[9px]';

    return (
      <div className={`absolute top-2 left-2 bg-black/70 backdrop-blur border border-emerald-400/20 rounded-lg px-2 py-1 ${labelClass} font-mono text-emerald-300 space-y-0.5`}
      >
        <div className="font-bold text-emerald-200">AI IDENTIFIED</div>
        <div className="text-emerald-300/90">Violation: {report.aiResult?.violationType || 'Unknown'}</div>
        <div className="text-emerald-300/90">Plate: {report.aiResult?.detectedPlate || 'N/A'}</div>
        <div className="text-emerald-300/90">Confidence: {(confidence * 100).toFixed(1)}%</div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-gray-900/50 p-4 rounded-xl border border-gray-800">
        <div>
          <h2 className="text-xl font-bold font-mono flex items-center gap-2">
            <FileText className="w-5 h-5 text-blue-400" />
            CITIZEN_REPORTS_MANAGER
          </h2>
          <p className="text-xs text-gray-500 font-mono mt-1">Review and process community-submitted traffic incidents</p>
        </div>
        
        <div className="flex items-center gap-2 bg-black/40 p-1 rounded-lg border border-gray-700">
          {[
            { id: 'ALL', label: 'All', count: Object.values(stats).reduce((sum, value) => sum + (Number(value) || 0), 0) },
            { id: 'NEEDS_REVIEW', label: 'Pending', count: stats['NEEDS_REVIEW'] || 0 },
            { id: 'ACCEPT', label: 'Accepted', count: stats['ACCEPT'] || 0 },
            { id: 'REJECT', label: 'Rejected', count: stats['REJECT'] || 0 },
            { id: 'QUEUED', label: 'Queued', count: stats['QUEUED'] || 0 },
            { id: 'PROCESSING', label: 'Processing', count: stats['PROCESSING'] || 0 }
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-mono transition-all flex items-center gap-2 ${
                filter === f.id 
                  ? 'bg-blue-600 text-white shadow-lg' 
                  : 'text-gray-500 hover:text-gray-300'
              }`}
            >
              {f.label}
              {f.count > 0 && (
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] ${filter === f.id ? 'bg-white text-blue-600' : 'bg-gray-800 text-gray-400'}`}>
                  {f.count}
                </span>
              )}
            </button>
          ))}
        </div>

      </div>

      <div className="grid grid-cols-1 gap-4">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 bg-gray-900/20 rounded-2xl border border-gray-800/50">
            <Loader2 className="w-8 h-8 text-blue-500 animate-spin mb-4" />
            <p className="text-gray-500 font-mono animate-pulse">FETCHING_DATA_RECORDS...</p>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-20 bg-red-900/10 rounded-2xl border border-red-500/20">
            <AlertTriangle className="w-12 h-12 text-red-400 mb-4" />
            <p className="text-red-300 font-mono text-sm">FAILED_TO_FETCH_REPORTS</p>
            <p className="text-red-400/80 text-xs mt-2">{error}</p>
          </div>
        ) : reports.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 bg-gray-900/20 rounded-2xl border border-gray-800/50">
            <CheckCircle2 className="w-12 h-12 text-gray-700 mb-4" />
            <p className="text-gray-500 font-mono text-lg">NO_REPORTS_FOUND</p>
            <p className="text-gray-600 text-sm">All clear! No reports in the {filter.toLowerCase()} queue.</p>
          </div>
        ) : (
          reports.map((report) => (
            <motion.div
              key={report.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden group hover:border-gray-700 transition-all shadow-lg"
            >
              <div className="p-4 flex flex-col md:flex-row gap-4 items-start md:items-center">
                <div className="w-full md:w-32 h-20 bg-black rounded-lg border border-gray-800 overflow-hidden flex-shrink-0 relative">
                  {resolveReportMedia(report).url ? (
                    resolveReportMedia(report).isVideo ? (
                      <div className="w-full h-full flex items-center justify-center bg-blue-900/20">
                        <video className="w-full h-full object-cover opacity-50" src={resolveReportMedia(report).url} muted />
                        <div className="absolute inset-0 flex items-center justify-center">
                          <ExternalLink className="w-6 h-6 text-white/50" />
                        </div>
                        {renderAiOverlay(report)}
                      </div>
                    ) : (
                      <>
                        <img src={resolveReportMedia(report).url} alt="Report Media" className="w-full h-full object-cover group-hover:scale-110 transition-transform" />
                        {renderAiOverlay(report)}
                      </>
                    )
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gray-800">
                      <FileText className="w-6 h-6 text-gray-600" />
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`text-[10px] px-2 py-0.5 rounded uppercase font-bold border ${getStatusColor(report.status)}`}>
                      {report.status}
                    </span>
                    <span className="text-xs text-gray-500 font-mono">ID: {report.id.slice(-8)}</span>
                  </div>
                  <h4 className="text-base font-bold text-gray-200 truncate">
                    {report.aiResult?.violationType || 'Unknown Violation'}
                  </h4>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1">
                    <div className="flex items-center gap-1 text-xs text-gray-500">
                      <Clock className="w-3 h-3" />
                      {new Date(report.eventTime).toLocaleString()}
                    </div>
                    <div className="flex items-center gap-1 text-xs text-gray-500">
                      <MapPin className="w-3 h-3" />
                      {report.location?.latitude?.toFixed(4) || '0.0000'}, {report.location?.longitude?.toFixed(4) || '0.0000'}
                    </div>

                  </div>
                </div>

                <div className="flex items-center gap-2 self-end md:self-center">
                   <button 
                    onClick={() => setExpandedId(expandedId === report.id ? null : report.id)}
                    className="p-2 hover:bg-white/5 rounded-lg transition-colors text-gray-400"
                  >
                    {expandedId === report.id ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                  </button>
                  {report.status === 'NEEDS_REVIEW' && (
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => setSelectedReport(report)}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-bold flex items-center gap-2 transition-all shadow-lg shadow-blue-900/20"
                      >
                        <Eye className="w-4 h-4" />
                        Review
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <AnimatePresence>
                {expandedId === report.id && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden bg-black/40 border-t border-gray-800"
                  >
                    <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="space-y-4">
                        <h5 className="text-xs font-bold text-gray-500 uppercase tracking-widest font-mono">Detection Analysis</h5>
                        <div className="bg-gray-900/50 p-4 rounded-xl border border-gray-800 space-y-3">
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-gray-400">Confidence Score</span>
                            <span className="text-sm font-mono text-blue-400">{(report.aiResult?.confidence * 100 || 0).toFixed(1)}%</span>
                          </div>
                          <div className="w-full bg-gray-800 h-1.5 rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-blue-500 transition-all duration-1000" 
                              style={{ width: `${(report.aiResult?.confidence || 0) * 100}%` }} 
                            />
                          </div>
                          <div className="flex justify-between items-center pt-2">
                            <span className="text-sm text-gray-400">Detected Plate</span>
                            <span className="text-sm font-mono text-emerald-400">{report.aiResult?.detectedPlate || 'N/A'}</span>
                          </div>
                        </div>

                        {report.notes && (
                          <>
                            <h5 className="text-xs font-bold text-gray-500 uppercase tracking-widest font-mono">User Notes</h5>
                            <div className="bg-gray-900/50 p-4 rounded-xl border border-gray-800">
                              <p className="text-sm text-gray-300 italic">"{report.notes}"</p>
                            </div>
                          </>
                        )}
                      </div>

                      <div className="space-y-4">
                        <h5 className="text-xs font-bold text-gray-500 uppercase tracking-widest font-mono">Visual Evidence</h5>
                        <div className="aspect-video bg-black rounded-xl border border-gray-800 overflow-hidden relative group/media">
                          {resolveReportMedia(report).url ? (
                            resolveReportMedia(report).isVideo ? (
                              <>
                                <video className="w-full h-full object-contain" src={resolveReportMedia(report).url} controls />
                                {renderAiOverlay(report, 'lg')}
                              </>
                            ) : (
                              <>
                                <img src={resolveReportMedia(report).url} alt="Evidence" className="w-full h-full object-contain" />
                                {renderAiOverlay(report, 'lg')}
                              </>
                            )
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-gray-600">No media evidence provided</div>
                          )}
                          <a 
                            href={report.mediaUrl} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="absolute top-2 right-2 p-2 bg-black/60 hover:bg-black/80 rounded-lg text-white opacity-0 group-hover/media:opacity-100 transition-opacity"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))
        )}
      </div>

      {/* Decision Modal */}
      <AnimatePresence>
        {selectedReport && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !actionLoading && setSelectedReport(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm" 
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-lg bg-gray-900 border border-gray-800 rounded-2xl shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-gray-800 flex justify-between items-center bg-gray-900/50">
                <div>
                  <h3 className="text-xl font-bold font-mono">DECISION_CONTROL</h3>
                  <p className="text-xs text-gray-500 font-mono">Reviewing Report {selectedReport.id.slice(-8)}</p>
                </div>
                <button 
                  onClick={() => setSelectedReport(null)}
                  disabled={actionLoading}
                  className="p-2 hover:bg-white/5 rounded-lg text-gray-500 hover:text-white transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="p-6 space-y-6">
                <div className="flex items-center gap-4 bg-black/40 p-4 rounded-xl border border-gray-800">
                  <div className="w-16 h-16 bg-gray-800 rounded-lg overflow-hidden flex-shrink-0">
                    {resolveReportMedia(selectedReport).url && !resolveReportMedia(selectedReport).isVideo ? (
                      <img src={resolveReportMedia(selectedReport).url} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                           <FileText className="w-6 h-6 text-gray-600" />
                        </div>
                      )}
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-200">{selectedReport.aiResult?.violationType || 'Unknown Violation'}</h4>
                    <p className="text-xs text-gray-500 mt-1">AI Confidence: {(selectedReport.aiResult?.confidence * 100 || 0).toFixed(1)}%</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-widest font-mono block">Decision Reason / Notes</label>
                  <textarea 
                    value={actionReason}
                    onChange={(e) => setActionReason(e.target.value)}
                    placeholder="Provide a reason for this decision (will be visible to the user)..."
                    className="w-full bg-black/50 border border-gray-700 rounded-xl p-4 text-sm text-gray-200 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all min-h-[100px] resize-none"
                    disabled={actionLoading}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4 pt-2">
                  <button
                    disabled={actionLoading}
                    onClick={() => handleDecision(selectedReport.id, 'REJECT')}
                    className="flex items-center justify-center gap-2 px-6 py-3 bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/30 rounded-xl font-bold transition-all disabled:opacity-50"
                  >
                    <XCircle className="w-5 h-5" />
                    REJECT
                  </button>
                  <button
                    disabled={actionLoading}
                    onClick={() => handleDecision(selectedReport.id, 'ACCEPT')}
                    className="flex items-center justify-center gap-2 px-6 py-3 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-500 border border-emerald-500/30 rounded-xl font-bold transition-all disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-5 h-5" />
                    ACCEPT
                  </button>
                </div>
                
                <button
                  disabled={actionLoading}
                  onClick={() => handleDecision(selectedReport.id, 'NEEDS_REVIEW')}
                  className="w-full flex items-center justify-center gap-2 px-6 py-2 bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-500 border border-yellow-500/30 rounded-xl text-xs font-mono transition-all disabled:opacity-50"
                >
                  <AlertTriangle className="w-4 h-4" />
                  RESET_TO_NEEDS_REVIEW
                </button>
              </div>

              {actionLoading && (
                <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px] flex items-center justify-center">
                  <div className="flex flex-col items-center gap-3">
                    <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
                    <span className="text-xs font-mono text-blue-400 animate-pulse">EXECUTING_TRANSACTION...</span>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
