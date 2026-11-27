# Location Features Configuration

## Google Maps API Setup

To enable the location detection and map features, you need to set up a Google Maps API key.

### 1. Create a Google Cloud Project and API Key

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the following APIs:
   - **Maps JavaScript API**
   - **Geocoding API**
   - **Places API** (optional, for advanced address search)
4. Create an API key (Credentials → Create Credentials → API Key)
5. Restrict the API key to your domain (optional but recommended)

### 2. Set Environment Variables

Create a `.env.local` file in the `client/` directory with:

```env
VITE_GOOGLE_MAPS_API_KEY=your_google_maps_api_key_here
```

Or for development, you can add it to `.env.development`:

```env
VITE_GOOGLE_MAPS_API_KEY=your_google_maps_api_key_here
VITE_API_BASE_URL=http://localhost:4000/api
```

### 3. Browser Requirements

- **Geolocation API**: Users must grant permission for the browser to access their location
- **HTTPS**: For production, location detection via HTTPS is required (HTTP works only on localhost)
- **Modern Browser**: Chrome, Firefox, Safari, Edge all support these APIs

## Features Implemented

### 1. Auto-Detect Current Location
- Button to get user's current GPS coordinates
- Uses browser's Geolocation API
- Shows accuracy with high precision (0.0001 decimal places)
- Includes error messages if location access is denied

### 2. Address Search
- Enter an address or nearby location name
- Uses Google Geocoding API to convert address to coordinates
- Supports partial addresses and landmarks
- Shows formatted address result

### 3. Map Picker
- Interactive Google Map with drag-and-drop marker
- Click on the map to pinpoint exact location
- Real-time coordinate display
- Zoom controls and street view options
- Useful for users who want to manually verify location

## Usage in ReportPage

The location section includes:

1. **Auto-detect Button**: Instantly fills latitude/longitude from device GPS
2. **Address Search**: Type an address and press Enter or click Search
3. **Map Picker Toggle**: Show/hide an interactive map for precise location selection
4. **Manual Input**: Users can directly edit latitude/longitude if needed
5. **Coordinate Display**: Shows current coordinates with 4 decimal place precision

## Error Handling

- **Permission Denied**: Guide users to enable location in browser settings
- **Location Unavailable**: Suggest using address search or map picker
- **Timeout**: Retry or use alternative method
- **Invalid Address**: Shows specific error message
- **Missing API Key**: Clear error message in browser console

## Testing

### Local Development
```bash
cd client
npm install
npm run dev
```

The app runs on `http://localhost:5174` by default.

### Testing Location Features
1. Open the browser DevTools
2. Go to Settings → Allow location access
3. Test auto-detect - should show your approximate location
4. Test address search - try "Statue of Liberty" or your city
5. Test map picker - click and drag to pinpoint locations

## Troubleshooting

### "Google Maps API key is not configured"
- Add `VITE_GOOGLE_MAPS_API_KEY` to `.env.local`
- Restart the dev server

### "Geolocation is not supported"
- Check browser compatibility
- Ensure HTTPS in production
- Check browser permissions

### Address Search Returns No Results
- Try a more specific address
- Check spelling
- Use full address format

### Map Not Displaying
- Verify API key has Maps JavaScript API enabled
- Check browser console for CORS errors
- Ensure Maps JavaScript API library is enabled in Google Cloud Console
