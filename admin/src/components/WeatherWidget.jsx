import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { CloudRain, Wind, Thermometer } from 'lucide-react';
import { useTranslation } from '../hooks/useTranslation';


const WEATHER_API_KEY = import.meta.env.VITE_OPENWEATHERMAP_API_KEY;

export default function WeatherWidget() {
  const { t } = useTranslation();
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!WEATHER_API_KEY) {
      setError('Weather API key not set');
      setLoading(false);
      return;
    }
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser');
      setLoading(false);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        const url = `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&appid=${WEATHER_API_KEY}&units=metric`;
        fetch(url)
          .then((res) => {
            if (!res.ok) throw new Error('Failed to fetch weather');
            return res.json();
          })
          .then((data) => {
            setWeather(data);
            setLoading(false);
          })
          .catch((err) => {
            setError(err.message);
            setLoading(false);
          });
      },
      (geoError) => {
        setError('Unable to retrieve your location');
        setLoading(false);
      }
    );
  }, []);

  let content;
  if (loading) {
    content = <div className="text-gray-400">Loading weather...</div>;
  } else if (error) {
    content = <div className="text-red-400">{error}</div>;
  } else if (weather) {
    const temp = Math.round(weather.main.temp);
    const desc = weather.weather[0].description;
    const wind = Math.round(weather.wind.speed * 3.6); // m/s to km/h
    const humidity = weather.main.humidity;
    const isRain = weather.weather[0].main.toLowerCase().includes('rain');

    content = (
      <>
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <motion.div 
              animate={{ y: [-2, 2, -2] }} 
              transition={{ repeat: Infinity, duration: 2 }}
            >
              <CloudRain className="w-12 h-12 text-blue-400" />
            </motion.div>
            <div>
              <div className="text-3xl font-bold font-mono text-white">{temp}°C</div>
              <div className="text-blue-300 text-sm capitalize">{desc}</div>
            </div>
          </div>
          <div className="space-y-2 text-sm text-gray-400 font-mono">
            <div className="flex items-center gap-2"><Wind className="w-4 h-4 text-gray-500" /> {wind} km/h</div>
            <div className="flex items-center gap-2"><Thermometer className="w-4 h-4 text-gray-500" /> {humidity}% Hum</div>
          </div>
        </div>
        {isRain && (
          <div className="bg-blue-900/20 border border-blue-500/30 rounded-lg p-3 relative overflow-hidden">
            <motion.div 
              animate={{ x: [-100, 300] }} 
              transition={{ repeat: Infinity, duration: 3, ease: "linear" }}
              className="absolute top-0 bottom-0 w-16 bg-gradient-to-r from-transparent via-blue-400/10 to-transparent -skew-x-12"
            />
            <p className="text-blue-300 text-sm relative z-10 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
              Rain detected: Signal timing increased by 15s to prevent skidding.
            </p>
          </div>
        )}
      </>
    );
  }

  return (
    <div className="bg-black/60 backdrop-blur-md border border-white/10 rounded-2xl p-6 relative overflow-hidden">
      <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-3xl" />
      <h3 className="text-xl font-bold text-gray-200 flex items-center gap-2 mb-6">
        <CloudRain className="w-5 h-5 text-blue-400" />
        {t('dashboard.sections.weather')}
      </h3>
      {content}
    </div>
  );
}
