import React, { useEffect, useState, useRef } from "react";
import { useAuth } from "../modules/auth/AuthContext";
import { reportsApi, storageApi } from "../services/apiClient";
import { useLocation } from "../hooks/useLocation";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Camera, 
  Upload, 
  X, 
  CheckCircle, 
  CheckCircle2, 
  MapPin, 
  Navigation, 
  AlertCircle, 
  Send, 
  Clock, 
  FileText, 
  History 
} from "lucide-react";

export function ReportPage() {
  const { accessToken } = useAuth();
  const locationHook = useLocation();

  // Step wizard state
  const [step, setStep] = useState(1);
  const [useCamera, setUseCamera] = useState(false);
  const [mediaSelected, setMediaSelected] = useState(false);

  // Form states
  const [selectedFile, setSelectedFile] = useState(null);
  const [locationType, setLocationType] = useState('auto');
  const [addressInput, setAddressInput] = useState("");
  const [coords, setCoords] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [eventDate, setEventDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [eventTime, setEventTime] = useState(() => new Date().toTimeString().slice(0, 5));

  // Incident states
  const [incidentType, setIncidentType] = useState('');
  const [severity, setSeverity] = useState('low');
  const [desc, setDesc] = useState('');

  // Status message and listing history
  const [status, setStatus] = useState("");
  const [submittedReports, setSubmittedReports] = useState([]);
  const [loadingReports, setLoadingReports] = useState(true);

  // Live camera reference
  const videoRef = useRef(null);

  // Fetch reports history on mount & poll every 15 seconds
  useEffect(() => {
    if (!accessToken) return;

    let active = true;

    const fetchReports = () => {
      setLoadingReports(true);
      reportsApi
        .listMyReports(accessToken)
        .then((data) => {
          if (active) setSubmittedReports(data?.data || []);
        })
        .catch(() => {
          if (active) setSubmittedReports([]);
        })
        .finally(() => {
          if (active) setLoadingReports(false);
        });
    };

    fetchReports();
    const interval = setInterval(fetchReports, 15000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [accessToken]);

  // Live Camera handlers
  const startCamera = async () => {
    setUseCamera(true);
    setStatus("");
    try {
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
      } catch (constraintError) {
        console.warn("Rear camera constraint not available, falling back:", constraintError);
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (e) {
      console.error(e);
      setStatus("❌ Camera access denied or unavailable.");
      setUseCamera(false);
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const tracks = videoRef.current.srcObject.getTracks();
      tracks.forEach(t => t.stop());
    }
    setUseCamera(false);
  };

  const captureMock = () => {
    try {
      if (videoRef.current) {
        const video = videoRef.current;
        const canvas = document.createElement("canvas");
        canvas.width = video.videoWidth || 640;
        canvas.height = video.videoHeight || 480;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        canvas.toBlob((blob) => {
          if (blob) {
            const capturedFile = new File([blob], `camera-scan-${Date.now()}.jpg`, { type: "image/jpeg" });
            setSelectedFile(capturedFile);
            setMediaSelected(true);
            stopCamera();
            setStatus("✓ Live image captured as evidence.");
            setTimeout(() => setStatus(""), 3000);
          }
        }, "image/jpeg");
      } else {
        stopCamera();
        setMediaSelected(true);
      }
    } catch (err) {
      console.error("Error capturing canvas image:", err);
      stopCamera();
      setMediaSelected(true);
    }
  };

  const handleFileSelect = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    setMediaSelected(true);
    event.target.value = "";
  };

  // Location detection handlers
  const handleDetectLocation = async () => {
    try {
      setStatus("Detecting your location...");
      const coordsData = await locationHook.detectCurrentLocation();
      setLatitude(coordsData.latitude);
      setLongitude(coordsData.longitude);
      setCoords(`${Number(coordsData.latitude).toFixed(4)}, ${Number(coordsData.longitude).toFixed(4)}`);
      setStatus("✓ Location detected successfully");
      setTimeout(() => setStatus(""), 3000);
    } catch (error) {
      setStatus(`❌ ${error.message}`);
    }
  };

  const handleGeocodeAddress = async () => {
    if (!addressInput.trim()) {
      setStatus("❌ Please enter an address");
      return;
    }

    try {
      setStatus("Geocoding address...");
      const result = await locationHook.geocodeAddress(addressInput);
      setLatitude(result.latitude);
      setLongitude(result.longitude);
      setCoords(`${Number(result.latitude).toFixed(4)}, ${Number(result.longitude).toFixed(4)}`);
      setStatus(`✓ Address found: ${result.formattedAddress}`);
      setTimeout(() => setStatus(""), 5000);
    } catch (error) {
      setStatus(`❌ ${error.message}`);
    }
  };

  // Submit report to server
  const handleSubmit = async (event) => {
    if (event) event.preventDefault();
    if (!selectedFile) {
      setStatus("❌ Please attach a photo or video as evidence before submitting.");
      return;
    }
    
    setStatus("Transmitting report to smart city grid...");
    try {
      let mediaUrl = "";
      let mediaKey = "";
      
      const uploaded = await storageApi.upload(selectedFile, accessToken);
      mediaUrl = uploaded.url;
      mediaKey = uploaded.key;
      
      const combinedDateTime = new Date(`${eventDate}T${eventTime}`);
      const enrichedNotes = `[Incident: ${incidentType || "General"}] [Severity: ${severity.toUpperCase()}] ${desc}`;
      
      const reportPayload = {
        latitude: Number(latitude),
        longitude: Number(longitude),
        eventTime: combinedDateTime.toISOString(),
        notes: enrichedNotes,
        metadata: {
          incidentType,
          severity,
          address: addressInput,
        },
        mediaUrl,
        mediaKey,
      };

      await reportsApi.createReport(reportPayload, accessToken);
      
      setStatus("Report transmitted successfully!");
      setStep(4);
      
      // Refresh reports list
      reportsApi.listMyReports(accessToken).then((data) => setSubmittedReports(data?.data || []));
      
      setTimeout(() => setStatus(""), 5000);
    } catch (error) {
      setStatus(`❌ ${error.message}`);
    }
  };

  const resetForm = () => {
    setStep(1);
    setMediaSelected(false);
    setSelectedFile(null);
    setIncidentType('');
    setSeverity('low');
    setDesc('');
    setStatus('');
  };

  const statusBadge = (statusStr) => {
    switch (statusStr) {
      case "ACCEPT":
        return { label: "ACCEPTED", bg: "rgba(16,185,129,0.12)", color: "#10b981" };
      case "REJECT":
        return { label: "REJECTED", bg: "rgba(239,68,68,0.12)", color: "#ef4444" };
      case "NEEDS_REVIEW":
        return { label: "NEEDS REVIEW", bg: "rgba(245,158,11,0.12)", color: "#f59e0b" };
      case "PROCESSING":
        return { label: "PROCESSING", bg: "rgba(59,130,246,0.12)", color: "#3b82f6" };
      case "QUEUED":
        return { label: "QUEUED", bg: "rgba(148,163,184,0.12)", color: "#94a3b8" };
      default:
        return { label: "PENDING", bg: "rgba(148,163,184,0.12)", color: "#94a3b8" };
    }
  };

  return (
    <div style={{ padding: "2rem", maxWidth: 1200, margin: "0 auto" }}>
      <div style={{ marginBottom: "2.5rem" }}>
        <h1 className="display-font" style={{ fontSize: "2.2rem", margin: 0 }}>Incident Reporting</h1>
        <p style={{ color: "var(--text-muted)", marginTop: "0.35rem" }}>
          Provide real-time data to the smart city grid to earn Trust Score and optimize emergency routing.
        </p>
      </div>

      <div className="stack" style={{ gap: "3rem" }}>
        {/* Form Wizard Column */}
        <section className="stack" style={{ maxWidth: 800, margin: "0 auto", width: "100%" }}>
          <div className="card glass stack" style={{ padding: 0, overflow: "hidden", border: "1px solid rgba(255,255,255,0.08)" }}>
            
            {/* Smooth Top Progress Bar */}
            <div style={{ height: "6px", background: "var(--bg-accent)", position: "relative" }}>
              <motion.div 
                style={{ height: "100%", background: "linear-gradient(90deg, var(--primary), var(--primary-strong))", position: "absolute", left: 0 }}
                animate={{ width: step === 1 ? '25%' : step === 2 ? '50%' : step === 3 ? '75%' : '100%' }}
                transition={{ duration: 0.3 }}
              />
            </div>

            <div style={{ padding: "2rem" }}>
              {status && (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  style={{ 
                    padding: '0.75rem 1rem', 
                    borderRadius: '10px', 
                    background: status.includes('❌') ? 'rgba(239,68,68,0.1)' : 'rgba(16,185,129,0.1)',
                    color: status.includes('❌') ? 'var(--danger)' : 'var(--accent)',
                    fontSize: '0.9rem',
                    border: '1px solid rgba(255,255,255,0.05)',
                    marginBottom: '1.5rem'
                  }}
                >
                  {status}
                </motion.div>
              )}

              <AnimatePresence mode="wait">
                {step === 1 && (
                  <motion.div
                    key="step1"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="stack"
                    style={{ gap: "1.5rem" }}
                  >
                    <div>
                      <h2 className="display-font" style={{ margin: 0, fontSize: "1.4rem" }}>Step 1: Visual Evidence</h2>
                      <p style={{ color: "var(--text-muted)", fontSize: "0.85rem", margin: "0.25rem 0 0" }}>Upload a photo/video or launch your live camera scanner.</p>
                    </div>

                    {!useCamera && !mediaSelected ? (
                      <div className="grid" style={{ gridTemplateColumns: "1fr 1fr", gap: "1.25rem" }}>
                        <button 
                          type="button"
                          onClick={startCamera}
                          className="outline"
                          style={{ 
                            display: "flex", 
                            flexDirection: "column", 
                            alignItems: "center", 
                            justifyContent: "center", 
                            padding: "2.5rem 1.5rem", 
                            borderRadius: "16px",
                            border: "2px dashed var(--primary)",
                            background: "rgba(6, 182, 212, 0.02)",
                            gap: "1rem",
                            cursor: "pointer"
                          }}
                        >
                          <Camera size={36} style={{ color: "var(--primary)" }} />
                          <span style={{ fontWeight: 700, fontSize: "0.95rem" }}>Open Live Camera</span>
                        </button>
                        <label 
                          style={{ 
                            display: "flex", 
                            flexDirection: "column", 
                            alignItems: "center", 
                            justifyContent: "center", 
                            padding: "2.5rem 1.5rem", 
                            borderRadius: "16px",
                            border: "2px dashed rgba(148, 163, 184, 0.35)",
                            background: "var(--bg-accent)",
                            cursor: "pointer",
                            gap: "1rem",
                            textAlign: "center"
                          }}
                        >
                          <input type="file" className="hidden" accept="image/*,video/*" onChange={handleFileSelect} style={{ display: "none" }} />
                          <Upload size={36} style={{ color: "var(--text-muted)" }} />
                          <div>
                            <span style={{ fontWeight: 700, fontSize: "0.95rem", display: "block", color: "var(--text-main)" }}>Upload File</span>
                            <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "0.25rem", display: "block" }}>JPG, PNG, MP4 up to 50MB</span>
                          </div>
                        </label>
                      </div>
                    ) : useCamera ? (
                      <div className="surface-soft" style={{ position: "relative", borderRadius: "16px", overflow: "hidden", background: "#000", aspectRatio: "16/9" }}>
                        <video ref={videoRef} autoPlay playsInline style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                        <div style={{ position: "absolute", bottom: "1rem", left: 0, right: 0, display: "flex", justifyContent: "center", gap: "1rem", zIndex: 10 }}>
                          <button type="button" onClick={stopCamera} className="primary" style={{ background: "var(--danger)", padding: "0.6rem 1.2rem", borderRadius: "30px", display: "flex", alignItems: "center", gap: "0.4rem" }}>
                            <X size={16} /> Close
                          </button>
                          <button type="button" onClick={captureMock} className="primary" style={{ background: "white", color: "black", padding: "0.6rem 1.8rem", borderRadius: "30px", fontWeight: 800 }}>
                            Capture AI Scan
                          </button>
                        </div>
                        <div style={{ position: "absolute", top: "1rem", left: "1rem", background: "rgba(239, 68, 68, 0.2)", border: "1px solid var(--danger)", color: "var(--danger)", padding: "0.25rem 0.65rem", borderRadius: "4px", fontSize: "0.7rem", fontWeight: 700, letterSpacing: "0.08em", animation: "pulse 2s infinite" }}>
                          REC LIVE
                        </div>
                      </div>
                    ) : (
                      <div className="surface-soft" style={{ position: "relative", borderRadius: "16px", padding: "3rem 1.5rem", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "rgba(6, 182, 212, 0.05)", border: "1px solid var(--primary-glow)", gap: "1rem" }}>
                        <CheckCircle size={48} style={{ color: "var(--primary)" }} />
                        <div style={{ textAlign: "center" }}>
                          <p style={{ margin: 0, fontWeight: 800, color: "var(--primary)", fontSize: "1.1rem" }}>EVIDENCE ATTACHED</p>
                          {selectedFile && <p style={{ margin: "0.25rem 0 0", fontSize: "0.85rem", color: "var(--text-muted)" }}>{selectedFile.name}</p>}
                        </div>
                        <button type="button" onClick={() => { setSelectedFile(null); setMediaSelected(false); }} style={{ position: "absolute", top: "1rem", right: "1rem", background: "rgba(0, 0, 0, 0.2)", border: "none", color: "var(--text-main)", borderRadius: "50%", width: "32px", height: "32px", display: "grid", placeItems: "center", cursor: "pointer" }}>
                          <X size={16} />
                        </button>
                      </div>
                    )}

                    <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "1rem", borderTop: "1px solid rgba(148, 163, 184, 0.15)", paddingTop: "1.25rem" }}>
                      <button 
                        type="button"
                        disabled={!mediaSelected}
                        onClick={() => setStep(2)}
                        className="primary"
                        style={{ opacity: mediaSelected ? 1 : 0.5, cursor: mediaSelected ? "pointer" : "not-allowed" }}
                      >
                        Next Step &rarr;
                      </button>
                    </div>
                  </motion.div>
                )}

                {step === 2 && (
                  <motion.div
                    key="step2"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="stack"
                    style={{ gap: "1.5rem" }}
                  >
                    <div>
                      <h2 className="display-font" style={{ margin: 0, fontSize: "1.4rem" }}>Step 2: Location & Time</h2>
                      <p style={{ color: "var(--text-muted)", fontSize: "0.85rem", margin: "0.25rem 0 0" }}>Where and when did this incident occur?</p>
                    </div>

                    <div className="grid" style={{ gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                      <button 
                        type="button" 
                        onClick={() => setLocationType('auto')} 
                        className="outline" 
                        style={{ 
                          display: "flex", 
                          flexDirection: "column", 
                          alignItems: "center", 
                          padding: "1rem", 
                          borderRadius: "12px",
                          border: locationType === 'auto' ? "2px solid var(--primary)" : "1px solid rgba(148, 163, 184, 0.3)",
                          background: locationType === 'auto' ? "rgba(6, 182, 212, 0.05)" : "transparent",
                          cursor: "pointer"
                        }}
                      >
                        <Navigation size={20} style={{ color: locationType === 'auto' ? "var(--primary)" : "var(--text-muted)", marginBottom: "0.5rem" }} />
                        <span style={{ fontSize: "0.85rem", fontWeight: 700, color: locationType === 'auto' ? "var(--primary)" : "var(--text-muted)" }}>Current GPS</span>
                      </button>
                      <button 
                        type="button" 
                        onClick={() => setLocationType('manual')} 
                        className="outline" 
                        style={{ 
                          display: "flex", 
                          flexDirection: "column", 
                          alignItems: "center", 
                          padding: "1rem", 
                          borderRadius: "12px",
                          border: locationType === 'manual' ? "2px solid var(--primary)" : "1px solid rgba(148, 163, 184, 0.3)",
                          background: locationType === 'manual' ? "rgba(6, 182, 212, 0.05)" : "transparent",
                          cursor: "pointer"
                        }}
                      >
                        <MapPin size={20} style={{ color: locationType === 'manual' ? "var(--primary)" : "var(--text-muted)", marginBottom: "0.5rem" }} />
                        <span style={{ fontSize: "0.85rem", fontWeight: 700, color: locationType === 'manual' ? "var(--primary)" : "var(--text-muted)" }}>Manual Entry</span>
                      </button>
                    </div>

                    {locationType === 'auto' ? (
                      <div className="surface-soft" style={{ padding: "1.5rem", borderRadius: "12px", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: "1rem" }}>
                        <button 
                          type="button"
                          onClick={handleDetectLocation}
                          className="outline"
                          style={{ display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.6rem 1.2rem", fontWeight: 700, cursor: "pointer" }}
                        >
                          <Navigation size={16} /> Get GPS Coordinates
                        </button>
                        {coords && (
                          <div>
                            <p style={{ margin: 0, color: "var(--primary)", fontFamily: "monospace", fontWeight: 700, fontSize: "0.95rem" }}>{coords}</p>
                            <p style={{ margin: "0.25rem 0 0", fontSize: "0.8rem", color: "var(--text-muted)" }}>Coordinates registered to city grid</p>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="stack" style={{ gap: "1rem" }}>
                        <div className="field">
                          <label>Full Address</label>
                          <div style={{ display: "flex", gap: "0.5rem" }}>
                            <input 
                              placeholder="Enter street, area or crossing..." 
                              value={addressInput} 
                              onChange={e => setAddressInput(e.target.value)} 
                            />
                            <button type="button" onClick={handleGeocodeAddress} className="primary" style={{ padding: "0 1.25rem", cursor: "pointer" }}>
                              Geocode
                            </button>
                          </div>
                        </div>
                        <div className="grid" style={{ gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                          <div className="field">
                            <label>Latitude</label>
                            <input type="number" step="any" placeholder="e.g. 19.0631" value={latitude} onChange={e => { setLatitude(e.target.value); setCoords(`${e.target.value}, ${longitude}`); }} />
                          </div>
                          <div className="field">
                            <label>Longitude</label>
                            <input type="number" step="any" placeholder="e.g. 83.8204" value={longitude} onChange={e => { setLongitude(e.target.value); setCoords(`${latitude}, ${e.target.value}`); }} />
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="grid" style={{ gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                      <div className="field">
                        <label>Date</label>
                        <input type="date" value={eventDate} onChange={e => setEventDate(e.target.value)} />
                      </div>
                      <div className="field">
                        <label>Time</label>
                        <input type="time" value={eventTime} onChange={e => setEventTime(e.target.value)} />
                      </div>
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between", marginTop: "1rem", borderTop: "1px solid rgba(148, 163, 184, 0.15)", paddingTop: "1.25rem" }}>
                      <button type="button" onClick={() => setStep(1)} className="outline" style={{ cursor: "pointer" }}>
                        &larr; Back
                      </button>
                      <button 
                        type="button" 
                        onClick={() => {
                          if (!latitude || !longitude) {
                            setStatus("❌ Please obtain or enter coordinate coordinates first.");
                            return;
                          }
                          setStatus("");
                          setStep(3);
                        }} 
                        className="primary"
                        style={{ cursor: "pointer" }}
                      >
                        Next Step &rarr;
                      </button>
                    </div>
                  </motion.div>
                )}

                {step === 3 && (
                  <motion.div
                    key="step3"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="stack"
                    style={{ gap: "1.5rem" }}
                  >
                    <div>
                      <h2 className="display-font" style={{ margin: 0, fontSize: "1.4rem" }}>Step 3: Details & Transmit</h2>
                      <p style={{ color: "var(--text-muted)", fontSize: "0.85rem", margin: "0.25rem 0 0" }}>Provide critical incident details before transmission.</p>
                    </div>

                    <div className="stack" style={{ gap: "1rem" }}>
                      <div className="field">
                        <label>Incident Category</label>
                        <select value={incidentType} onChange={e => setIncidentType(e.target.value)}>
                          <option value="">Select Incident Type...</option>
                          <option value="Accident">Accident / Collision</option>
                          <option value="Hazard">Road Hazard / Obstruction</option>
                          <option value="Violation">Traffic Violation</option>
                          <option value="Infrastructure">Infrastructure Damage</option>
                        </select>
                      </div>

                      <div className="field">
                        <label>Severity Level</label>
                        <select value={severity} onChange={e => setSeverity(e.target.value)}>
                          <option value="low">Severity: Low (Minor disturbance)</option>
                          <option value="medium">Severity: Medium (Lane blocked)</option>
                          <option value="high">Severity: High (Critical hazard / Emergency)</option>
                        </select>
                      </div>

                      <div className="field">
                        <label>Additional Notes / Description</label>
                        <textarea rows={4} value={desc} onChange={e => setDesc(e.target.value)} placeholder="Describe details (e.g. number of vehicles, lanes blocked, danger levels)..." />
                      </div>
                    </div>

                    <div style={{ background: "rgba(6, 182, 212, 0.04)", border: "1px solid var(--primary-glow)", padding: "1.1rem", borderRadius: "12px", display: "flex", gap: "0.75rem", alignItems: "flex-start" }}>
                      <AlertCircle size={20} style={{ color: "var(--primary)", flexShrink: 0, marginTop: "2px" }} />
                      <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--text-muted)", lineHeight: 1.45 }}>
                        By transmitting, this report is dispatched directly to the central AI grid for validation and emergency routing optimization. Providing false reports negatively impacts your Trust Score.
                      </p>
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between", marginTop: "1rem", borderTop: "1px solid rgba(148, 163, 184, 0.15)", paddingTop: "1.25rem" }}>
                      <button type="button" onClick={() => setStep(2)} className="outline" style={{ cursor: "pointer" }}>
                        &larr; Back
                      </button>
                      <button 
                        type="button" 
                        onClick={handleSubmit} 
                        className="primary" 
                        style={{ 
                          background: "linear-gradient(135deg, var(--danger), #f59e0b)", 
                          color: "white", 
                          padding: "0.8rem 2rem", 
                          fontWeight: 800, 
                          boxShadow: "0 0 20px rgba(239, 68, 68, 0.25)",
                          cursor: "pointer"
                        }}
                      >
                        Transmit Report
                      </button>
                    </div>
                  </motion.div>
                )}

                {step === 4 && (
                  <motion.div
                    key="step4"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    style={{ textAlign: "center", padding: "2.5rem 1rem", display: "flex", flexDirection: "column", alignItems: "center", gap: "1.5rem" }}
                  >
                    <div style={{ width: "80px", height: "80px", borderRadius: "50%", background: "rgba(34, 197, 94, 0.12)", display: "grid", placeItems: "center" }}>
                      <CheckCircle2 size={48} style={{ color: "var(--success)" }} />
                    </div>
                    <div>
                      <h2 className="display-font" style={{ margin: 0, fontSize: "1.6rem" }}>Report Transmitted Successfully</h2>
                      <p style={{ color: "var(--text-muted)", fontSize: "0.9rem", marginTop: "0.5rem", maxWidth: "420px", margin: "0.5rem auto 0", lineHeight: 1.5 }}>
                        Your incident data has been routed to the central city AI grid. Our automated validation pipeline is scanning the file evidence.
                      </p>
                    </div>

                    <div style={{ background: "linear-gradient(135deg, rgba(6, 182, 212, 0.08), rgba(59, 130, 246, 0.08))", border: "1px solid var(--primary-glow)", padding: "1.25rem 2.5rem", borderRadius: "16px" }}>
                      <p style={{ margin: 0, fontSize: "0.7rem", fontWeight: 700, color: "var(--primary)", letterSpacing: "0.12em", textTransform: "uppercase" }}>REWARDS AWARDED</p>
                      <p style={{ margin: "0.25rem 0 0", fontSize: "1.8rem", fontWeight: 900, color: "var(--text-main)" }}>+50 XP</p>
                    </div>

                    <button type="button" onClick={resetForm} className="primary" style={{ padding: "0.8rem 2.2rem", fontWeight: 700, cursor: "pointer" }}>
                      Submit Another Report
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </section>

        {/* History Column */}
        <section className="stack" style={{ gap: "1.5rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <h2 className="display-font" style={{ margin: 0, fontSize: "1.6rem" }}>Your History</h2>
              <p style={{ color: "var(--text-muted)", fontSize: "0.85rem", margin: "0.15rem 0 0" }}>Recent reports you've submitted</p>
            </div>
            <span style={{ fontSize: "0.65rem", background: "rgba(6, 182, 212, 0.1)", color: "var(--primary)", border: "1px solid var(--primary-glow)", padding: "0.25rem 0.65rem", borderRadius: "20px", fontWeight: 700 }}>
              +100 XP / verified
            </span>
          </div>

          <div className="grid" style={{ gap: "1.5rem" }}>
            {loadingReports ? (
              <div className="card glass" style={{ textAlign: "center", padding: "3rem 1.5rem", color: "var(--text-muted)", gridColumn: "1 / -1" }}>
                <span className="animate-spin" style={{ display: "inline-block", width: "24px", height: "24px", border: "2px solid currentColor", borderTopColor: "transparent", borderRadius: "50%", marginBottom: "0.75rem" }} />
                <p style={{ margin: 0, fontSize: "0.85rem" }}>Retrieving submitted reports...</p>
              </div>
            ) : submittedReports.length === 0 ? (
              <div className="card glass" style={{ textAlign: "center", padding: "4rem 2rem", color: "var(--text-muted)", display: "flex", flexDirection: "column", alignItems: "center", gap: "1rem", gridColumn: "1 / -1" }}>
                <History size={40} style={{ opacity: 0.2 }} />
                <p style={{ margin: 0, fontSize: "0.9rem" }}>No reports submitted yet.</p>
              </div>
            ) : (
              submittedReports.map((report) => {
                const badge = statusBadge(report.status);
                return (
                  <motion.article 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    key={report.id} 
                    className="card glass"
                    style={{ borderLeft: "3px solid var(--primary)", padding: "1.25rem", position: "relative", overflow: "hidden" }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "1rem" }}>
                      <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", fontFamily: "monospace" }}>
                        {new Date(report.eventTime).toLocaleString()}
                      </span>
                      <span style={{ 
                        fontSize: "0.65rem",
                        background: badge.bg,
                        color: badge.color,
                        padding: "0.2rem 0.5rem",
                        borderRadius: "4px",
                        fontWeight: 700,
                        letterSpacing: "0.05em"
                      }}>
                        {badge.label}
                      </span>
                    </div>
                    
                    <p style={{ margin: "0.75rem 0", fontSize: "0.9rem", fontWeight: 500, color: "var(--text-main)", lineHeight: 1.45 }}>
                      {report.notes || "General incident report submitted"}
                    </p>

                    <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", fontSize: "0.75rem", color: "var(--text-muted)" }}>
                      <MapPin size={12} style={{ color: "var(--primary)" }} /> 
                      <span>{report.location?.latitude?.toFixed(4)}, {report.location?.longitude?.toFixed(4)}</span>
                    </div>
                  </motion.article>
                );
              })
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
