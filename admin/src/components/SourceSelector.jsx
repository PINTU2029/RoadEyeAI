import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { Link as LinkIcon, Upload, Power, ShieldAlert, CameraOff, Smartphone } from "lucide-react";
import { useTraffic } from "../TrafficContext";
import { useTranslation } from "../hooks/useTranslation";

export default function SourceSelector() {
  const { t } = useTranslation();
  const { setSource, API_BASE, source } = useTraffic();
  const [url, setUrl] = useState("");
  const [file, setFile] = useState(null);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);
  const [mobileStreaming, setMobileStreaming] = useState(false);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const socketRef = useRef(null);
  const streamRef = useRef(null);
  const frameTimerRef = useRef(null);

  const isMobileActive = source?.type === 'mobile';

  useEffect(() => {
    return () => {
      stopMobileCamera({ skipBackend: true, silent: true });
    };
  }, []);

  const stopMobileCamera = async ({ skipBackend = false, silent = false } = {}) => {
    if (frameTimerRef.current) {
      clearInterval(frameTimerRef.current);
      frameTimerRef.current = null;
    }

    if (socketRef.current) {
      socketRef.current.emit("camera:stop");
      socketRef.current.close();
      socketRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    if (!skipBackend) {
      try {
        await fetch(`${API_BASE}/api/sources/clear`, { method: "POST" });
      } catch (_error) {
        // Ignore backend failures when stopping local stream.
      }
    }

    setMobileStreaming(false);
    if (!silent) {
      setStatus("Mobile camera stopped.");
    }
  };

  const startMobileCamera = async () => {
    setLoading(true);
    setStatus("Requesting mobile camera...");

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("media devices unavailable");
      }

      await stopMobileCamera({ skipBackend: true, silent: true });

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      const socket = io(API_BASE, { transports: ["websocket"] });
      socketRef.current = socket;

      const res = await fetch(`${API_BASE}/api/sources/mobile`, { method: "POST" });
      const data = await res.json();
      setSource(data.source);

      const sendFrame = async () => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (!video || !canvas || video.readyState < 2 || !socketRef.current) return;

        const targetWidth = 640;
        const scale = targetWidth / Math.max(1, video.videoWidth);
        const targetHeight = Math.max(1, Math.round(video.videoHeight * scale));

        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(video, 0, 0, targetWidth, targetHeight);

        canvas.toBlob(async (blob) => {
          if (!blob || !socketRef.current) return;
          const buffer = await blob.arrayBuffer();
          socketRef.current.emit("camera:frame", {
            data: buffer,
            mimeType: blob.type || "image/jpeg",
            width: targetWidth,
            height: targetHeight,
            ts: Date.now(),
          });
        }, "image/jpeg", 0.7);
      };

      frameTimerRef.current = setInterval(sendFrame, 80);
      setMobileStreaming(true);
      setStatus("Mobile camera streaming...");
    } catch (_error) {
      setStatus("Unable to access mobile camera.");
      await stopMobileCamera({ skipBackend: true, silent: true });
    } finally {
      setLoading(false);
    }
  };

  async function submitUrl() {
    if (!url) return;
    setLoading(true);
    setStatus("Sending URL source...");
    await stopMobileCamera({ skipBackend: true, silent: true });
    try {
      const res = await fetch(`${API_BASE}/api/sources/url`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = await res.json();
      setStatus("URL source is active");
      setSource(data.source);
    } catch (_error) {
      setStatus("Unable to connect to backend");
    } finally {
      setLoading(false);
    }
  }

  async function uploadMedia() {
    if (!file) return;
    setLoading(true);
    setStatus("Uploading media...");
    await stopMobileCamera({ skipBackend: true, silent: true });
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch(`${API_BASE}/api/sources/upload`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      setStatus(`Uploaded: ${file.name}`);
      setSource(data.source);
    } catch (_error) {
      setStatus("Unable to connect to backend");
    } finally {
      setLoading(false);
    }
  }

  async function clearSource() {
    setLoading(true);
    setStatus("Stopping AI engine...");
    await stopMobileCamera({ skipBackend: true, silent: true });
    try {
      await fetch(`${API_BASE}/api/sources/clear`, { method: "POST" });
      setStatus("Processing stopped. Pipeline idle.");
      setSource(null);
    } catch (_error) {
      setStatus("Unable to connect to backend");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="bg-black/60 backdrop-blur-md border border-white/10 rounded-2xl p-6 relative overflow-hidden">
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-xl font-bold bg-clip-text text-transparent bg-linear-to-r from-blue-400 to-emerald-400 flex items-center gap-2">
          <Power className="w-5 h-5 text-blue-400" />
          {t('dashboard.pipeline.title')}
        </h3>
        <button 
          onClick={clearSource}
          className="flex items-center gap-2 bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/30 px-3 py-1.5 rounded-lg transition-all active:scale-95 text-xs font-bold uppercase tracking-widest"
        >
          <ShieldAlert className="w-4 h-4" /> {t('dashboard.pipeline.killSwitch')}
        </button>
      </div>

      <div className="space-y-4">
        <div className="flex gap-2">
          <button
            onClick={startMobileCamera}
            disabled={loading || isMobileActive || mobileStreaming}
            className={`flex-1 flex items-center justify-between p-4 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-all group ${isMobileActive || mobileStreaming ? 'opacity-50 cursor-default' : ''}`}
          >
            <div className="flex items-center gap-3">
              <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-lg group-hover:scale-110 transition-transform">
                <Smartphone className="w-5 h-5" />
              </div>
              <div className="text-left">
                <p className="text-sm font-bold">{t('dashboard.pipeline.mobile.title')}</p>
                <p className="text-[10px] text-gray-500 uppercase font-mono">{t('dashboard.pipeline.mobile.subtitle')}</p>
              </div>
            </div>
            {(isMobileActive || mobileStreaming) && <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />}
          </button>

          {(isMobileActive || mobileStreaming) && (
            <button
              onClick={() => stopMobileCamera()}
              disabled={loading}
              className="px-4 bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/30 rounded-xl transition-all active:scale-95 group flex items-center justify-center"
              title="Stop Mobile Camera"
            >
              <CameraOff className="w-5 h-5 group-hover:scale-110 transition-transform" />
            </button>
          )}
        </div>

        <div className="p-4 bg-white/5 border border-white/10 rounded-xl space-y-3">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-lg">
              <LinkIcon className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold">{t('dashboard.pipeline.url.title')}</p>
              <p className="text-[10px] text-gray-500 uppercase font-mono">{t('dashboard.pipeline.url.subtitle')}</p>
            </div>
          </div>
          <div className="flex gap-2">
            <input 
              type="url" 
              placeholder={t('dashboard.pipeline.url.placeholder')}
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="flex-1 bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500/50 transition-colors"
            />
            <button 
              onClick={submitUrl}
              disabled={loading || !url}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold transition-all active:scale-95 disabled:opacity-50 disabled:pointer-events-none"
            >
              {t('dashboard.pipeline.url.button')}
            </button>
          </div>
        </div>

        <div className="p-4 bg-white/5 border border-white/10 rounded-xl space-y-3">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-purple-500/10 text-purple-400 rounded-lg">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold">{t('dashboard.pipeline.upload.title')}</p>
              <p className="text-[10px] text-gray-500 uppercase font-mono">{t('dashboard.pipeline.upload.subtitle')}</p>
            </div>
          </div>
          <div className="flex gap-2">
            <input 
              type="file" 
              accept="video/*,image/*"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="flex-1 text-xs text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-white/5 file:text-gray-300 hover:file:bg-white/10 cursor-pointer"
            />
            <button 
              onClick={uploadMedia}
              disabled={loading || !file}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold transition-all active:scale-95 disabled:opacity-50 disabled:pointer-events-none"
            >
              {t('dashboard.pipeline.upload.button')}
            </button>
          </div>
        </div>
      </div>

      <div className="mt-6 p-3 bg-black/40 border border-white/5 rounded-lg">
        <p className="text-[10px] text-gray-500 font-mono uppercase tracking-widest mb-1">{t('dashboard.pipeline.status.label')}</p>
        <p className="text-xs text-blue-400 font-medium truncate">{status || t('dashboard.pipeline.status.idle')}</p>
      </div>

      <video ref={videoRef} className="hidden" playsInline muted />
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}
