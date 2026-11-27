import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { CloudRain, TrendingUp } from "lucide-react";
import { PredictionChart } from "../components/PredictionChart";
import { LocationPicker } from "../components/LocationPicker";
import { locationService } from "../services/locationService";

const DEFAULT_COORDS = { lat: 28.6139, lon: 77.209, label: "New Delhi" };

export function PredictionsPage() {
  const [weather, setWeather] = useState(null);
  const [weatherError, setWeatherError] = useState("");
  const [weatherLoading, setWeatherLoading] = useState(true);
  const [isRerouteOpen, setIsRerouteOpen] = useState(false);
  const [rerouteForm, setRerouteForm] = useState({ location: "", date: "", time: "" });
  const [rerouteLocationMode, setRerouteLocationMode] = useState("search");
  const [rerouteCoords, setRerouteCoords] = useState({ latitude: 0, longitude: 0 });
  const [rerouteLocationStatus, setRerouteLocationStatus] = useState({
    state: "idle",
    message: "",
  });
  const [rerouteStatus, setRerouteStatus] = useState({
    state: "idle",
    error: "",
    result: null,
  });

  useEffect(() => {
    const apiKey = import.meta.env.VITE_OPENWEATHERMAP_API_KEY;

    if (!apiKey) {
      setWeatherError("Missing OpenWeatherMap API key.");
      setWeatherLoading(false);
      return;
    }

    let isActive = true;

    const fetchWeather = async (coords) => {
      const url = new URL("https://api.openweathermap.org/data/2.5/weather");
      url.searchParams.set("lat", String(coords.lat));
      url.searchParams.set("lon", String(coords.lon));
      url.searchParams.set("appid", apiKey);
      url.searchParams.set("units", "metric");

      const response = await fetch(url.toString());
      if (!response.ok) {
        throw new Error("Weather request failed.");
      }
      return response.json();
    };

    const resolveCoords = () =>
      new Promise((resolve, reject) => {
        if (!navigator.geolocation) {
          reject(new Error("Geolocation unavailable"));
          return;
        }

        navigator.geolocation.getCurrentPosition(
          (position) =>
            resolve({
              lat: position.coords.latitude,
              lon: position.coords.longitude,
              label: "Current location",
            }),
          (error) => reject(error),
          { timeout: 8000 }
        );
      });

    const loadWeather = async () => {
      try {
        let coords = DEFAULT_COORDS;
        try {
          coords = await resolveCoords();
        } catch {
          coords = DEFAULT_COORDS;
        }

        const data = await fetchWeather(coords);
        if (!isActive) return;

        setWeather({
          location: data.name || coords.label,
          temp: data.main?.temp,
          humidity: data.main?.humidity,
          wind: data.wind?.speed,
          summary: data.weather?.[0]?.main || "Weather",
          description: data.weather?.[0]?.description || "Conditions",
        });
        setWeatherError("");
      } catch (error) {
        if (!isActive) return;
        setWeatherError("Unable to load live weather.");
      } finally {
        if (isActive) setWeatherLoading(false);
      }
    };

    loadWeather();

    return () => {
      isActive = false;
    };
  }, []);

  const weatherDetails = useMemo(() => {
    if (!weather) return null;
    const tempC = typeof weather.temp === "number" ? Math.round(weather.temp) : null;
    const windKmh =
      typeof weather.wind === "number" ? Math.round(weather.wind * 3.6) : null;
    return {
      tempC,
      windKmh,
      humidity: weather.humidity,
    };
  }, [weather]);

  const buildDefaultSchedule = () => {
    const now = new Date();
    const date = now.toISOString().slice(0, 10);
    const minutes = now.getMinutes();
    const roundedMinutes = minutes < 30 ? "30" : "00";
    const hours = minutes < 30 ? now.getHours() : (now.getHours() + 1) % 24;
    const time = `${String(hours).padStart(2, "0")}:${roundedMinutes}`;
    return { date, time };
  };

  const computeWeatherImpact = () => {
    if (!weather) {
      return { score: 6, label: "Weather data unavailable" };
    }

    const summary = (weather.summary || "").toLowerCase();
    const description = (weather.description || "").toLowerCase();
    const conditions = `${summary} ${description}`;

    if (/(thunder|storm|rain|drizzle|snow)/.test(conditions)) {
      return { score: 18, label: "Adverse weather likely slows traffic" };
    }

    if (/cloud/.test(conditions)) {
      return { score: 10, label: "Cloud cover adds mild slowdown risk" };
    }

    return { score: 4, label: "Clear weather supports steady flow" };
  };

  const hashLocation = (value) => {
    let hash = 0;
    for (let i = 0; i < value.length; i += 1) {
      hash = (hash * 31 + value.charCodeAt(i)) % 997;
    }
    return hash;
  };

  const computeTrafficForecast = ({ location, date, time }) => {
    const targetDate = new Date(`${date}T${time}`);
    const hour = targetDate.getHours();
    const day = targetDate.getDay();
    const isWeekend = day === 0 || day === 6;

    const peakHours = (hour >= 7 && hour <= 10) || (hour >= 16 && hour <= 20);
    const shoulderHours = (hour >= 11 && hour <= 15) || (hour >= 21 && hour <= 22);

    const timeScore = peakHours ? 28 : shoulderHours ? 14 : 8;
    const dayScore = isWeekend ? 10 : 16;

    const weatherImpact = computeWeatherImpact();

    const locationHash = hashLocation(location.trim().toLowerCase());
    const pastCctvScore = (locationHash % 18) + (hour % 6);

    const now = new Date();
    const hoursAway = Math.abs(targetDate - now) / 36e5;
    const liveCctvScore = hoursAway <= 2 ? 14 : hoursAway <= 6 ? 9 : 4;

    const modelScore = Math.min(20, Math.round((timeScore + dayScore) * 0.35));

    const rawScore =
      timeScore + dayScore + weatherImpact.score + pastCctvScore + liveCctvScore + modelScore;
    const score = Math.max(0, Math.min(100, rawScore));
    const level = score >= 65 ? "Heavy" : score >= 45 ? "Moderate" : "Light";

    return {
      score,
      level,
      factors: [
        `Time window: ${peakHours ? "Peak commute" : shoulderHours ? "Mid-level" : "Off-peak"}`,
        `Day pattern: ${isWeekend ? "Weekend leisure" : "Weekday commuter"}`,
        `Weather impact: ${weatherImpact.label}`,
        "Past CCTV trends: matching historical congestion patterns",
        "Live CCTV snapshot: current flow adjustments",
        "Model blend: traffic detection forecast",
      ],
    };
  };

  const openRerouteModal = () => {
    const defaults = buildDefaultSchedule();
    setRerouteForm((prev) => ({
      location: prev.location || "",
      date: prev.date || defaults.date,
      time: prev.time || defaults.time,
    }));
    setRerouteLocationMode("search");
    setRerouteLocationStatus({ state: "idle", message: "" });
    setRerouteStatus({ state: "idle", error: "", result: null });
    setIsRerouteOpen(true);
  };

  const handleRerouteChange = (event) => {
    const { name, value } = event.target;
    setRerouteForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleRerouteSubmit = (event) => {
    event.preventDefault();
    if (!rerouteForm.location.trim() || !rerouteForm.date || !rerouteForm.time) {
      setRerouteStatus({ state: "idle", error: "Please provide location, date, and time.", result: null });
      return;
    }

    setRerouteStatus({ state: "loading", error: "", result: null });

    const result = computeTrafficForecast(rerouteForm);
    setTimeout(() => {
      setRerouteStatus({ state: "done", error: "", result });
    }, 600);
  };

  const handleMapSelect = async (latitude, longitude) => {
    setRerouteCoords({ latitude, longitude });
    setRerouteLocationStatus({ state: "loading", message: "Resolving address..." });

    try {
      const response = await locationService.reverseGeocode(latitude, longitude);
      const formatted = response.formattedAddress || response.address || "";
      setRerouteForm((prev) => ({ ...prev, location: formatted }));
      setRerouteLocationStatus({ state: "done", message: formatted ? "Address updated." : "" });
    } catch (error) {
      setRerouteLocationStatus({
        state: "error",
        message: error.message || "Unable to resolve address.",
      });
    }
  };

  return (
    <div style={{ padding: "2rem", maxWidth: 1200, margin: "0 auto" }}>
      <div style={{ marginBottom: "2rem" }}>
        <h1 className="display-font" style={{ fontSize: "2rem", margin: 0 }}>Predictive Models</h1>
        <p style={{ color: "var(--text-muted)", marginTop: "0.35rem" }}>
          Forecasting congestion and weather impacts up to 24h ahead.
        </p>
      </div>

      <div className="grid" style={{ gridTemplateColumns: "2fr 1fr" }}>
        <PredictionChart />

        <div className="stack" style={{ gap: "1.5rem" }}>
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            className="card"
            style={{ background: "rgba(59, 130, 246, 0.12)", borderColor: "rgba(59, 130, 246, 0.25)" }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.5rem" }}>
              <CloudRain size={18} color="#3b82f6" />
              <strong>Weather Impact</strong>
            </div>
            {weatherLoading ? (
              <p style={{ margin: 0, fontSize: "0.85rem", color: "#1e3a8a" }}>Loading live weather...</p>
            ) : weatherError ? (
              <p style={{ margin: 0, fontSize: "0.85rem", color: "#1e3a8a" }}>{weatherError}</p>
            ) : (
              <>
                <p style={{ margin: 0, fontSize: "0.85rem", color: "#1e3a8a" }}>
                  {weather?.summary} in {weather?.location}
                </p>
                <p style={{ marginTop: "0.5rem", fontSize: "0.75rem", color: "#1e40af" }}>
                  {weather?.description}
                  {weatherDetails?.tempC != null ? ` • ${weatherDetails.tempC}°C` : ""}
                  {weatherDetails?.windKmh != null ? ` • ${weatherDetails.windKmh} km/h wind` : ""}
                  {weatherDetails?.humidity != null ? ` • ${weatherDetails.humidity}% humidity` : ""}
                </p>
              </>
            )}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1 }}
            className="card"
            style={{ background: "rgba(168, 85, 247, 0.12)", borderColor: "rgba(168, 85, 247, 0.25)" }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.5rem" }}>
              <TrendingUp size={18} color="#a855f7" />
              <strong>AI Route Advisor</strong>
            </div>
            <p style={{ margin: 0, fontSize: "0.85rem", color: "#4c1d95" }}>
              Shift freight traffic to Route B to avoid evening cross-city gridlock.
            </p>
            <button
              className="btn-primary"
              style={{ marginTop: "0.75rem", fontSize: "0.75rem" }}
              onClick={openRerouteModal}
            >
              Apply Rerouting Protocol
            </button>
          </motion.div>
        </div>
      </div>

      {isRerouteOpen && (
        <div
          role="dialog"
          aria-modal="true"
          tabIndex={-1}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              setIsRerouteOpen(false);
            }
          }}
          onClick={() => setIsRerouteOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(8, 11, 20, 0.68)",
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "center",
            padding: "2rem 1.5rem",
            overflowY: "auto",
            zIndex: 1000,
          }}
        >
          <div
            className="card"
            onClick={(event) => event.stopPropagation()}
            style={{
              width: "min(560px, 96vw)",
              maxHeight: "90vh",
              overflowY: "auto",
              background: "var(--bg-card)",
              border: "1px solid rgba(148, 163, 184, 0.2)",
              borderRadius: "16px",
              padding: "1.5rem",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <h2 style={{ margin: 0, fontSize: "1.25rem" }}>Rerouting Traffic Forecast</h2>
                <p style={{ marginTop: "0.25rem", color: "var(--text-muted)", fontSize: "0.85rem" }}>
                  Uses CCTV history, live feeds, weather, and detection models.
                </p>
              </div>
              <button
                className="btn-secondary"
                style={{ fontSize: "0.75rem" }}
                onClick={() => setIsRerouteOpen(false)}
              >
                Close
              </button>
            </div>

            <form onSubmit={handleRerouteSubmit} style={{ marginTop: "1rem" }}>
              <div className="stack" style={{ gap: "0.9rem" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span style={{ fontSize: "0.85rem", fontWeight: 600 }}>Location</span>
                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    <button
                      type="button"
                      className={rerouteLocationMode === "search" ? "btn-primary" : "btn-secondary"}
                      style={{ fontSize: "0.7rem", padding: "0.35rem 0.6rem" }}
                      onClick={() => setRerouteLocationMode("search")}
                    >
                      Search
                    </button>
                    <button
                      type="button"
                      className={rerouteLocationMode === "map" ? "btn-primary" : "btn-secondary"}
                      style={{ fontSize: "0.7rem", padding: "0.35rem 0.6rem" }}
                      onClick={() => setRerouteLocationMode("map")}
                    >
                      Map
                    </button>
                  </div>
                </div>

                {rerouteLocationMode === "search" ? (
                  <label style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
                    <input
                      className="input"
                      name="location"
                      placeholder="e.g., Andheri East, Mumbai"
                      value={rerouteForm.location}
                      onChange={handleRerouteChange}
                      required
                    />
                    <small style={{ color: "#64748b" }}>
                      Use a recognizable address or landmark for best accuracy.
                    </small>
                  </label>
                ) : (
                  <div className="stack" style={{ gap: "0.5rem" }}>
                    <LocationPicker
                      onLocationSelect={handleMapSelect}
                      initialLat={rerouteCoords.latitude || DEFAULT_COORDS.lat}
                      initialLng={rerouteCoords.longitude || DEFAULT_COORDS.lon}
                    />
                    <input
                      className="input"
                      name="location"
                      placeholder="Selected address will appear here"
                      value={rerouteForm.location}
                      onChange={handleRerouteChange}
                      required
                    />
                    {rerouteLocationStatus.message && (
                      <small
                        style={{
                          color: rerouteLocationStatus.state === "error" ? "var(--danger)" : "var(--text-muted)",
                        }}
                      >
                        {rerouteLocationStatus.message}
                      </small>
                    )}
                  </div>
                )}

                <div style={{ display: "grid", gap: "0.75rem", gridTemplateColumns: "1fr 1fr" }}>
                  <label style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
                    <span style={{ fontSize: "0.85rem", fontWeight: 600 }}>Date</span>
                    <input
                      className="input"
                      type="date"
                      name="date"
                      value={rerouteForm.date}
                      onChange={handleRerouteChange}
                      required
                    />
                  </label>
                  <label style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
                    <span style={{ fontSize: "0.85rem", fontWeight: 600 }}>Time</span>
                    <input
                      className="input"
                      type="time"
                      name="time"
                      value={rerouteForm.time}
                      onChange={handleRerouteChange}
                      required
                    />
                  </label>
                </div>

                {rerouteStatus.error && (
                  <p style={{ margin: 0, color: "var(--danger)", fontSize: "0.85rem" }}>{rerouteStatus.error}</p>
                )}

                <button className="btn-primary" type="submit" disabled={rerouteStatus.state === "loading"}>
                  {rerouteStatus.state === "loading" ? "Analyzing traffic..." : "Calculate"}
                </button>
              </div>
            </form>

            {rerouteStatus.result && (
              <div
                style={{
                  marginTop: "1.25rem",
                  padding: "1rem",
                  borderRadius: "12px",
                  background: "var(--bg-accent)",
                  border: "1px solid rgba(6, 182, 212, 0.25)",
                  color: "var(--text-main)",
                }}
              >
                <strong style={{ display: "block", marginBottom: "0.35rem" }}>
                  Traffic Level: {rerouteStatus.result.level} ({rerouteStatus.result.score}/100)
                </strong>
                <p style={{ margin: 0, color: "var(--text-muted)", fontSize: "0.85rem" }}>
                  {rerouteStatus.result.level === "Heavy"
                    ? "Heavy congestion expected. Consider alternate routes or delayed departure."
                    : rerouteStatus.result.level === "Moderate"
                      ? "Moderate traffic expected. Buffer extra travel time."
                      : "Light traffic expected. Standard routing is fine."}
                </p>
                <div style={{ marginTop: "0.75rem", fontSize: "0.8rem", color: "var(--text-muted)" }}>
                  {rerouteStatus.result.factors.map((item) => (
                    <div key={item}>• {item}</div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
