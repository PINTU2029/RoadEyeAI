import { useState } from "react";
import { locationService } from "../services/locationService";

export function useLocation() {
  const [location, setLocation] = useState({
    latitude: "",
    longitude: "",
    address: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const detectCurrentLocation = async () => {
    try {
      setLoading(true);
      setError("");
      const coords = await locationService.getCurrentLocation();
      setLocation({
        latitude: coords.latitude,
        longitude: coords.longitude,
        address: "",
      });
      return coords;
    } catch (err) {
      const errorMsg = err.message || "Failed to detect location";
      setError(errorMsg);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const geocodeAddress = async (address) => {
    try {
      setLoading(true);
      setError("");
      const result = await locationService.geocodeAddress(address);
      setLocation({
        latitude: result.latitude,
        longitude: result.longitude,
        address: result.formattedAddress,
      });
      return result;
    } catch (err) {
      const errorMsg = err.message || "Failed to geocode address";
      setError(errorMsg);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const updateLocation = (latitude, longitude) => {
    setLocation((prev) => ({
      ...prev,
      latitude,
      longitude,
    }));
  };

  const clearError = () => {
    setError("");
  };

  return {
    location,
    loading,
    error,
    detectCurrentLocation,
    geocodeAddress,
    updateLocation,
    clearError,
    setLocation,
  };
}
