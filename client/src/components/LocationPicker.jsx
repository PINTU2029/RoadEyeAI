import { useEffect, useRef, useState } from "react";
import { locationService } from "../services/locationService";

export function LocationPicker({ onLocationSelect, initialLat, initialLng }) {
  const mapContainer = useRef(null);
  const map = useRef(null);
  const marker = useRef(null);
  const mapsRef = useRef(null);
  const onSelectRef = useRef(onLocationSelect);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [coords, setCoords] = useState({
    latitude: initialLat || 0,
    longitude: initialLng || 0,
  });

  useEffect(() => {
    onSelectRef.current = onLocationSelect;
  }, [onLocationSelect]);

  useEffect(() => {
    const initializeMap = async () => {
      try {
        setLoading(true);
        setError("");
        
        const { maps } = await locationService.getInstances();
        mapsRef.current = maps;
        
        const defaultLocation = {
          lat: coords.latitude || 40.7128,
          lng: coords.longitude || -74.006,
        };

        const mapInstance = new maps.Map(mapContainer.current, {
          zoom: 15,
          center: defaultLocation,
          mapTypeControl: true,
          fullscreenControl: true,
          zoomControl: true,
          streetViewControl: false,
        });

        // Create marker
        marker.current = new maps.Marker({
          position: defaultLocation,
          map: mapInstance,
          draggable: true,
          title: "Drag to adjust location",
        });

        // Update coordinates when marker is dragged
        marker.current.addListener("dragend", (event) => {
          const newLat = event.latLng.lat();
          const newLng = event.latLng.lng();
          setCoords({ latitude: newLat, longitude: newLng });
          if (onSelectRef.current) {
            onSelectRef.current(newLat, newLng);
          }
        });

        // Update coordinates when map is clicked
        mapInstance.addListener("click", (event) => {
          const newLat = event.latLng.lat();
          const newLng = event.latLng.lng();
          marker.current.setPosition({ lat: newLat, lng: newLng });
          setCoords({ latitude: newLat, longitude: newLng });
          if (onSelectRef.current) {
            onSelectRef.current(newLat, newLng);
          }
        });

        map.current = mapInstance;
        setLoading(false);
      } catch (err) {
        setError(err.message || "Failed to initialize map");
        setLoading(false);
      }
    };

    if (mapContainer.current && !map.current) {
      initializeMap();
    }

    return () => {
      if (marker.current) {
        marker.current.setMap(null);
        marker.current = null;
      }
      if (mapsRef.current && map.current) {
        mapsRef.current.event.clearInstanceListeners(map.current);
        map.current = null;
      }
      if (mapContainer.current) {
        mapContainer.current.innerHTML = "";
      }
      mapsRef.current = null;
    };
  }, []);

  // Update map center when initial coordinates change
  useEffect(() => {
    if (map.current && (initialLat !== undefined || initialLng !== undefined)) {
      const newLocation = {
        lat: initialLat || 0,
        lng: initialLng || 0,
      };
      map.current.setCenter(newLocation);
      if (marker.current) {
        marker.current.setPosition(newLocation);
      }
      setCoords({ latitude: initialLat || 0, longitude: initialLng || 0 });
    }
  }, [initialLat, initialLng]);

  if (error) {
    return <div className="error-message">Map Error: {error}</div>;
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <div className="field">
        <span>Coordinates</span>
        <div
          style={{
            display: "flex",
            gap: "1rem",
            fontSize: "0.9rem",
            padding: "0.5rem",
            backgroundColor: "var(--bg-accent)",
            color: "var(--text-main)",
            borderRadius: "4px",
            border: "1px solid rgba(148, 163, 184, 0.35)",
          }}
        >
          <span>Lat: {coords.latitude.toFixed(6)}</span>
          <span>Lng: {coords.longitude.toFixed(6)}</span>
        </div>
        <small style={{ color: "#666", marginTop: "0.5rem", display: "block" }}>
          Click on the map or drag the marker to pinpoint location
        </small>
      </div>
      <div
        style={{
          width: "100%",
          height: "400px",
          borderRadius: "8px",
          overflow: "hidden",
          border: "1px solid #ddd",
          position: "relative",
        }}
      >
        <div
          ref={mapContainer}
          style={{ width: "100%", height: "100%" }}
        />
        {loading && (
          <div style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "rgba(255, 255, 255, 0.9)",
            zIndex: 10,
          }}>
            <span>Loading map...</span>
          </div>
        )}
      </div>
    </div>
  );
}
