# Location Features Architecture

## Component Structure

```
ReportPage.jsx
├── useLocation Hook
│   ├── detectCurrentLocation() → Browser Geolocation API
│   ├── geocodeAddress() → Google Geocoding API
│   └── updateLocation() → Internal state
│
├── Location Detection UI
│   ├── Auto-detect Button
│   ├── Address Search Input + Search Button
│   ├── Latitude/Longitude Inputs
│   └── Error Message Display
│
└── LocationPicker Component
    ├── Google Maps Instance
    │   ├── Map Container (400px height)
    │   ├── Draggable Marker
    │   ├── Click-to-pin Handler
    │   └── Zoom/Pan Controls
    │
    └── Coordinate Display
        └── Real-time Lat/Lng Values
```

## Data Flow

### Auto-Detect Flow
```
User clicks "Auto-detect"
    ↓
handleDetectLocation()
    ↓
locationHook.detectCurrentLocation()
    ↓
navigator.geolocation.getCurrentPosition()
    ↓
Browser requests user permission
    ↓
User approves
    ↓
Returns { latitude, longitude }
    ↓
setPayload() updates form
    ↓
UI displays coordinates
```

### Address Search Flow
```
User enters address + clicks "Search"
    ↓
handleGeocodeAddress()
    ↓
locationHook.geocodeAddress(address)
    ↓
Google Geocoding API
    ↓
Returns { latitude, longitude, formattedAddress }
    ↓
setPayload() updates form
    ↓
UI displays result & coordinates
```

### Map Picker Flow
```
User clicks "Show Map Picker"
    ↓
LocationPicker component renders
    ↓
Google Maps loads
    ↓
User clicks map OR drags marker
    ↓
Map click/drag handlers fire
    ↓
handleLocationFromMap(lat, lng)
    ↓
setPayload() updates form
    ↓
Coordinates display in real-time
```

## External APIs

### 1. Browser Geolocation API
```
Navigator.geolocation.getCurrentPosition()
├── Input: None
├── Output: { coords: { latitude, longitude, accuracy } }
└── Requires: User Permission
```

### 2. Google Maps JavaScript API
```
Multiple APIs via @googlemaps/js-api-loader:
├── Maps JavaScript API
│   └── Renders interactive map
├── Geocoding API
│   ├── geocode() - Address → Coordinates
│   └── geocode() - Coordinates → Address
└── Places API (optional)
    └── For advanced address search
```

## Service Layer

### locationService.js
```javascript
export const locationService = {
  getCurrentLocation()      // Browser Geolocation
  geocodeAddress()          // Address → Coords
  reverseGeocode()          // Coords → Address
  initMaps()                // Initialize Google Maps
  getInstances()            // Get Maps & Geocoder objects
}
```

### Hook Layer

### useLocation.js
```javascript
export function useLocation() {
  return {
    location: { latitude, longitude, address },
    loading: boolean,
    error: string,
    detectCurrentLocation(),
    geocodeAddress(),
    updateLocation(),
    clearError(),
    setLocation()
  }
}
```

## Component Hierarchy

```
App
└── ReportPage
    ├── Location Controls
    │   ├── Auto-detect Button
    │   ├── Address Search
    │   ├── Map Toggle Button
    │   └── Lat/Lng Inputs
    │
    └── LocationPicker (conditional)
        ├── Map Container
        ├── Marker
        └── Coordinate Display

File Upload
└── (rest of form)
```

## State Management

### ReportPage State
```javascript
const [payload, setPayload] = {
  latitude: "",      // Number as string for form
  longitude: "",     // Number as string for form
  eventTime: "",
  notes: ""
}

const [showMapPicker, setShowMapPicker] = false
const [addressInput, setAddressInput] = ""
const locationHook = useLocation()
```

### useLocation Hook State
```javascript
const [location, setLocation] = {
  latitude: "",
  longitude: "",
  address: ""
}
const [loading, setLoading] = false
const [error, setError] = ""
```

## Error Handling

### Geolocation Errors
```
├── PERMISSION_DENIED (code: 1)
│   └── "Location permission denied..."
├── POSITION_UNAVAILABLE (code: 2)
│   └── "Location information is unavailable"
└── TIMEOUT (code: 3)
    └── "Request timed out"
```

### Geocoding Errors
```
├── Empty address
│   └── "Address cannot be empty"
├── No results
│   └── "No results found for address: ..."
└── API error
    └── Error from Google API
```

### Map Errors
```
├── Missing API key
│   └── "Google Maps API key not configured"
├── API not loaded
│   └── "Failed to initialize map"
└── CORS issues
    └── Check API key restrictions
```

## Performance Considerations

### Lazy Loading
- Google Maps loads only when needed
- Geolocation API called on user action
- No blocking operations on page load

### Caching
- Maps instance cached after first load
- Geocoder instance cached
- Prevents duplicate API calls

### Timeouts
- Geolocation timeout: 10 seconds
- Google Maps load timeout: Handled by loader library
- Address search: No timeout (user can retry)

## Security

### API Key Protection
```
Recommendation:
- Restrict API key to domain in Google Cloud Console
- Use separate key for dev vs production
- Monitor API usage in Google Cloud Console
- Set up billing alerts
```

### Data Privacy
```
├── Geolocation: User grants explicit permission
├── API Calls: HTTPS only in production
├── Data Storage: Coordinates stored with report
└── Retention: Subject to app's data retention policy
```

## Responsive Design

```
Desktop (1200px+)
├── Map at 400px height
├── Buttons side-by-side
└── Grid layout for coordinates

Tablet (768px-1199px)
├── Map at 400px height
├── Buttons stack or side-by-side
└── Responsive grid

Mobile (< 768px)
├── Map at 300px height
├── Buttons stack vertically
└── Full-width inputs
```

## Browser Compatibility

```
Modern Browsers (2023+)
├── Chrome 90+
├── Firefox 88+
├── Safari 14+
├── Edge 90+
└── Opera 76+

Features:
├── Geolocation API: All modern browsers
├── Google Maps API: All modern browsers
├── LocalStorage (for potential future use)
└── Fetch API: All modern browsers
```

## Future Enhancements

```
Possible additions:
├── Search suggestions/autocomplete
├── Nearby places display
├── Saved locations
├── Location history
├── Accuracy radius display
├── Street view integration
├── Transit/satellite map options
└── Offline fallback
```

## Metrics to Monitor

```
User Actions:
├── Auto-detect success rate
├── Address search success rate
├── Map picker usage percentage
├── Manual input usage percentage

Performance:
├── Map load time
├── Geocoding API response time
├── Geolocation detection time

Errors:
├── Permission denied rate
├── Invalid address rate
├── API timeout rate
└── Map load failure rate
```
