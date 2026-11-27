# Quick Start Guide: Location Features

## ⚡ 5-Minute Setup

### Step 1: Get Google Maps API Key (2 min)
1. Go to https://console.cloud.google.com/
2. Click "Select a Project" → "New Project" → Enter "Traffic System" → Create
3. Search for and enable:
   - **Maps JavaScript API**
   - **Geocoding API**
4. Go to Credentials → "Create Credentials" → "API Key"
5. Copy the key

### Step 2: Configure Environment (1 min)
Create file: `client/.env.local`

```env
VITE_GOOGLE_MAPS_API_KEY=paste_your_key_here
```

Save the file.

### Step 3: Install & Run (2 min)
```bash
cd client
npm install
npm run dev
```

✅ Done! Visit http://localhost:5174

---

## 🎯 Test the Features

### Test 1: Auto-Detect
1. Open the Citizen Reporting page
2. See latitude/longitude auto-populate in a few seconds
3. Try clicking "📍 Auto-detect Location" again

### Test 2: Address Search
1. Type "Statue of Liberty, NYC" in address field
2. Click "Search"
3. See latitude/longitude update to that location

### Test 3: Map Picker
1. Click "🗺️ Show Map Picker"
2. See an interactive map
3. Click on the map to pinpoint a location
4. Or drag the red marker to move it
5. Watch coordinates update in real-time

### Test 4: Manual Input
1. Click the latitude or longitude input fields
2. Type exact coordinates manually
3. They accept decimal values like `40.7128`

---

## ✨ User Experience Features

| Action | Result |
|--------|--------|
| Visit report page | Location auto-detects (silent) |
| Click Auto-detect | Gets current location instantly |
| Type address + Search | Converts address to coordinates |
| Drag map marker | Coordinates update in real-time |
| Click on map | Marker moves, coordinates update |
| Edit lat/lng manually | Direct input supported |

---

## 🐛 Troubleshooting

### ❌ "Google Maps API key is not configured"
**Solution**: Add `VITE_GOOGLE_MAPS_API_KEY` to `.env.local` and restart dev server

### ❌ Permission denied for location
**Solution**: Click your browser's location icon → Allow location access → Refresh

### ❌ "No results found for address"
**Solution**: Try a more specific address or use map picker instead

### ❌ Map not showing
**Solution**: 
- Verify API key is correct
- Check Google Cloud Console that Maps API is enabled
- Try incognito/private browsing mode

---

## 📚 Full Documentation

See `LOCATION_SETUP.md` for detailed setup, API configuration, and advanced troubleshooting.

See `LOCATION_IMPLEMENTATION_SUMMARY.md` for technical architecture and feature overview.

---

## 🚀 You're Ready!

The location features are now fully integrated:
- ✅ Auto-detect current location
- ✅ Search by address
- ✅ Interactive map picker
- ✅ Manual coordinate input
- ✅ Error handling
- ✅ Real-time updates

Enjoy your enhanced reporting system! 🎉
