import React, { useEffect } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Eye } from "lucide-react";
import { useAppContext } from "../context/AppContext";
import "./Splash.css";

export default function Splash() {
  const navigate = useNavigate();
  const { setHasSeenSplash } = useAppContext();

  useEffect(() => {
    const t = setTimeout(() => {
      setHasSeenSplash(true);
      navigate("/landing");
    }, 4000);
    return () => clearTimeout(t);
  }, [navigate, setHasSeenSplash]);

  return (
    <div className="splash-container">
      {/* 3D Perspective Grid Background */}
      <div className="splash-grid" />
      
      {/* Central Eye / Logo */}
      <motion.div 
        className="splash-content"
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 1, ease: "easeOut" }}
      >
        <div className="splash-eye-wrapper">
          <Eye size={72} className="splash-eye-icon" />
          
          {/* Laser Scanning Line */}
          <div className="splash-scan-line" />
        </div>
        
        {/* Animated Cybernetic Header */}
        <motion.h1 
          className="splash-title"
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.5, duration: 0.8 }}
        >
          ROADEYE AI
        </motion.h1>
        
        {/* Animated Loading Status */}
        <motion.p 
          className="splash-subtitle"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1, duration: 1 }}
        >
          Initializing Smart City Grid...
        </motion.p>
      </motion.div>
    </div>
  );
}
