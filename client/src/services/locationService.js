import { Loader } from "@googlemaps/js-api-loader";

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

let geocoder = null;
let mapsInstance = null;

// Initialize Google Maps
const initMaps = async () => {
  if (mapsInstance) return mapsInstance;

  if (!GOOGLE_MAPS_API_KEY) {
    throw new Error("Google Maps API key is not configured. Set VITE_GOOGLE_MAPS_API_KEY environment variable.");
  }

  const loader = new Loader({
    apiKey: GOOGLE_MAPS_API_KEY,
    version: "weekly",
    libraries: ["maps", "places"],
  });

  mapsInstance = await loader.load();
  return mapsInstance;
};

// Initialize Geocoder
const getGeocoder = async () => {
  if (geocoder) return geocoder;
  await initMaps();
  geocoder = new google.maps.Geocoder();
  return geocoder;
};

const getBrowserCurrentPosition = () => {
  if (!navigator.geolocation) {
    throw new Error("Location is not supported in this browser.");
  }

  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 10000,
    });
  });
};

export const locationService = {
  /**
   * Get user's current location using the browser geolocation API.
   * In Capacitor Android, the WebView geolocation prompt is the safest
   * path and avoids the crashing native permission bridge.
   * @returns {Promise<{latitude: number, longitude: number}>}
   */
  getCurrentLocation: async () => {
    try {
      const position = await getBrowserCurrentPosition();

      return {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      };
    } catch (error) {
      let message = error.message || "Unable to retrieve your location";
      if (error.code === 1) {
        message = "Location permission denied. Please enable location access in your device settings.";
      }
      throw new Error(message);
    }
  },

  /**
   * Geocode an address to get latitude and longitude
   * @param {string} address - The address to geocode
   * @returns {Promise<{latitude: number, longitude: number, formattedAddress: string}>}
   */
  geocodeAddress: async (address) => {
    if (!address || address.trim() === "") {
      throw new Error("Address cannot be empty");
    }

    const geocoderInstance = await getGeocoder();
    const results = await geocoderInstance.geocode({ address });

    if (!results || results.results.length === 0) {
      throw new Error(`No results found for address: ${address}`);
    }

    const location = results.results[0].geometry.location;
    return {
      latitude: location.lat(),
      longitude: location.lng(),
      formattedAddress: results.results[0].formatted_address,
    };
  },

  /**
   * Reverse geocode coordinates to get address
   * @param {number} latitude - The latitude
   * @param {number} longitude - The longitude
   * @returns {Promise<{address: string, formattedAddress: string}>}
   */
  reverseGeocode: async (latitude, longitude) => {
    const geocoderInstance = await getGeocoder();
    const results = await geocoderInstance.geocode({
      location: { lat: latitude, lng: longitude },
    });

    if (!results || results.results.length === 0) {
      throw new Error("No address found for these coordinates");
    }

    return {
      address: results.results[0].address_components.map((c) => c.long_name).join(", "),
      formattedAddress: results.results[0].formatted_address,
    };
  },

  /**
   * Initialize and return Google Maps instance
   * @returns {Promise<google.maps.Map>}
   */
  initMaps,

  /**
   * Get Maps and Geocoder instances
   * @returns {Promise<{maps: Object, geocoder: Object}>}
   */
  getInstances: async () => {
    await initMaps();
    const geocoderInstance = await getGeocoder();
    return {
      maps: google.maps,
      geocoder: geocoderInstance,
    };
  },
};
