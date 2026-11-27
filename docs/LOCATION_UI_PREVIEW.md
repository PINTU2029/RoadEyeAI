# UI Preview - Location Features

## Report Form Layout

```
┌──────────────────────────────────────────────────────────┐
│  🚗 Smart Traffic Management - Citizen Reporting          │
└──────────────────────────────────────────────────────────┘

FORM SECTION 1: EVIDENCE
┌─────────────────────────────────────────────────────────┐
│ Evidence File                                             │
│ ┌────────────────────────────────────────────────────────┐│
│ │ [Choose File] No file chosen                            ││
│ └────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────┘

FORM SECTION 2: LOCATION DETAILS (NEW!)
┌─────────────────────────────────────────────────────────┐
│ 📍 Location Details                                       │
│                                                           │
│ [📍 Auto-detect Location]  [🗺️ Show Map Picker]         │
│                                                           │
│ Or search by address:                                     │
│ ┌────────────────────────────────────────────────────────┐│
│ │ Enter address or nearby location           [Search]    ││
│ └────────────────────────────────────────────────────────┘│
│                                                           │
│ [MAP APPEARS HERE WHEN TOGGLED - 400px height]           │
│ ┌────────────────────────────────────────────────────────┐│
│ │                                                         ││
│ │        📍 Draggable Marker                             ││
│ │         ↓                                               ││
│ │   ┌─────────────┐                                       ││
│ │   │   🗺 MAP    │  (click to pin, drag marker)         ││
│ │   │             │                                       ││
│ │   │   🔺        │  [+] [-] Controls                     ││
│ │   └─────────────┘                                       ││
│ │                                                         ││
│ │ Lat: 40.7128  |  Lng: -74.0060                         ││
│ │                                                         ││
│ └────────────────────────────────────────────────────────┘│
│                                                           │
│ Latitude          │ Longitude                             │
│ ┌────────────────┐│┌────────────────┐                    │
│ │ 40.7128        │││ -74.0060       │                    │
│ └────────────────┘│└────────────────┘                    │
│                                                           │
│ ❌ Location permission denied. Enable...  [dismiss]       │
└─────────────────────────────────────────────────────────┘

FORM SECTION 3: EVENT TIME
┌─────────────────────────────────────────────────────────┐
│ Event Time                                                │
│ ┌────────────────────────────────────────────────────────┐│
│ │ 2026-05-05T14:30                                       ││
│ └────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────┘

FORM SECTION 4: NOTES
┌─────────────────────────────────────────────────────────┐
│ Notes                                                     │
│ ┌────────────────────────────────────────────────────────┐│
│ │ Describe what you observed...                          ││
│ │                                                         ││
│ │                                                         ││
│ │                                                         ││
│ └────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│ [Upload + Trigger AI Processing]  [BLUE PRIMARY BUTTON] │
│                                                           │
│ ✓ Report submitted successfully!  [status message]       │
└─────────────────────────────────────────────────────────┘

SUBMITTED REPORTS SECTION
┌─────────────────────────────────────────────────────────┐
│ Your Submitted Reports                                    │
│                                                           │
│ ┌──────────────────────────────────────────────────────┐ │
│ │ 2026-05-05 at 14:30                     [✓ ACCEPT]   │ │
│ │                                                       │ │
│ │ Location: 40.7128, -74.0060                          │ │
│ │ Notes: Traffic congestion at intersection            │ │
│ │ Evidence: [View Media]                               │ │
│ │ Decision: Vehicle violation detected                 │ │
│ └──────────────────────────────────────────────────────┘ │
│                                                           │
│ ┌──────────────────────────────────────────────────────┐ │
│ │ 2026-05-04 at 16:45                     [❌ REJECT]  │ │
│ │                                                       │ │
│ │ Location: 40.7614, -73.9776                          │ │
│ │ Notes: Accident reported                             │ │
│ │ Evidence: [View Media]                               │ │
│ │ Decision: Insufficient evidence                      │ │
│ └──────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────┘
```

---

## 🎬 User Interaction Flows

### Flow 1: Auto-Detect Location
```
User opens page
    ↓
Location auto-detects silently
    ↓
✓ Location auto-detected  (notification, 3 sec)
    ↓
Lat/Lng fields filled with coordinates
    ↓
User can click "Auto-detect Location" again to refresh
```

### Flow 2: Address Search
```
User types "Times Square, NYC" in address field
    ↓
User presses Enter or clicks "Search"
    ↓
Status shows: "Geocoding address..."
    ↓
✓ Address found: Times Square, New York, NY, USA
    ↓
Lat/Lng fields update automatically
    ↓
Coordinates display: Lat: 40.7580, Lng: -73.9855
```

### Flow 3: Map Picker
```
User clicks "🗺️ Show Map Picker"
    ↓
Interactive Google Map appears (400px height)
    ↓
User sees map with red draggable marker
    ↓
Option A: Click on map
    └─ Marker moves to clicked location
       └─ Coordinates update in real-time
       └─ Displays: "Lat: X.XXXX, Lng: Y.YYYY"

Option B: Drag marker
    └─ As dragging, coordinates update
       └─ Coordinates update in real-time
       └─ When released, final coordinates shown

User clicks "Hide Map" when done
    ↓
Map disappears, coordinates remain in fields
```

### Flow 4: Manual Coordinate Entry
```
User clicks Latitude field
    ↓
User types: 40.7128
    ↓
User clicks Longitude field
    ↓
User types: -74.0060
    ↓
Coordinates saved in form state
```

### Flow 5: Submit Report with Location
```
All form fields filled:
├─ Evidence file: ✓ selected
├─ Latitude: ✓ 40.7128
├─ Longitude: ✓ -74.0060
├─ Event Time: ✓ 2026-05-05 14:30
└─ Notes: ✓ (optional) "Traffic violation at..."
    ↓
User clicks "Upload + Trigger AI Processing"
    ↓
Status: "Requesting signed upload URL..."
    ↓
Status: "Uploading file to Cloudflare R2..."
    ↓
Status: "Submitting report for AI validation..."
    ↓
✓ Report submitted successfully!
    ↓
Form resets for next report
```

---

## 🎨 Visual States

### Button States

**Auto-detect Button - Normal**
```
┌────────────────────────────────────┐
│ 📍 Auto-detect Location            │
└────────────────────────────────────┘
```

**Auto-detect Button - Loading**
```
┌────────────────────────────────────┐
│ ⏳ Detecting...                      │
└────────────────────────────────────┘
```

**Map Toggle Button - Closed**
```
┌────────────────────────────────────┐
│ 🗺️ Show Map Picker                  │
└────────────────────────────────────┘
```

**Map Toggle Button - Open**
```
┌────────────────────────────────────┐
│ 🗺️ Hide Map                         │
└────────────────────────────────────┘
```

### Status Messages

**Success States**
```
✓ Location auto-detected
✓ Location detected successfully
✓ Address found: Times Square, New York, NY, USA
✓ Location updated from map
✓ Report submitted successfully! AI verification is queued.
```

**Error States**
```
❌ Please enter an address
❌ Location permission denied. Enable in browser settings.
❌ Location information is unavailable.
❌ No results found for address: Invalid Place
❌ R2 Error: ... Contact admin if this persists.
❌ Submission failed: ...
```

**Loading States**
```
⏳ Detecting your location...
⏳ Geocoding address...
⏳ Requesting signed upload URL...
⏳ Uploading file to Cloudflare R2...
⏳ Submitting report for AI validation...
Loading reports...
```

---

## 📱 Responsive Breakpoints

### Desktop (1200px+)
```
┌──────────────────────────────────────┐
│ 📍 Location Details                  │
│                                      │
│ [Auto-detect] [Show Map]             │
│                                      │
│ Or search: [Address] [Search]        │
│                                      │
│ ┌──────────────────────────────────┐ │
│ │                                  │ │
│ │      FULL WIDTH MAP (400px)       │ │
│ │                                  │ │
│ └──────────────────────────────────┘ │
│                                      │
│ Lat: [field]  |  Lng: [field]       │
│                                      │
│ ✓ Coordinates ready                  │
└──────────────────────────────────────┘
```

### Tablet (768px-1199px)
```
┌─────────────────────────────────┐
│ 📍 Location Details             │
│                                 │
│ [Auto-detect] [Show Map]        │
│                                 │
│ Or search:                      │
│ ┌─────────────────────────────┐ │
│ │ Address      │  [Search]    │ │
│ └─────────────────────────────┘ │
│                                 │
│ ┌─────────────────────────────┐ │
│ │    MAP (350px)               │ │
│ └─────────────────────────────┘ │
│                                 │
│ Lat: [field]  Lng: [field]     │
└─────────────────────────────────┘
```

### Mobile (< 768px)
```
┌─────────────────────┐
│ 📍 Location Details │
│                     │
│ [Auto-detect]       │
│ [Show Map]          │
│                     │
│ Search by address:  │
│ ┌─────────────────┐ │
│ │ Address         │ │
│ └─────────────────┘ │
│ ┌─────────────────┐ │
│ │ [Search]        │ │
│ └─────────────────┘ │
│                     │
│ ┌─────────────────┐ │
│ │  MAP (300px)    │ │
│ │                 │ │
│ └─────────────────┘ │
│                     │
│ ┌─────────────────┐ │
│ │ Lat:    [field] │ │
│ └─────────────────┘ │
│ ┌─────────────────┐ │
│ │ Lng:    [field] │ │
│ └─────────────────┘ │
│                     │
│ ✓ Ready to submit   │
└─────────────────────┘
```

---

## 🎯 Key Visual Elements

### Coordinate Display
```
┌────────────────────────────────────┐
│ Coordinates                         │
│ ┌────────────────────────────────┐ │
│ │ Lat: 40.7128  |  Lng: -74.0060│ │
│ │ (gray background, fixed display)  │
│ └────────────────────────────────┘ │
│ Small text: "Click map or drag...  │
└────────────────────────────────────┘
```

### Location Cards in Report History
```
┌─────────────────────────────────────────┐
│ 2026-05-05 at 14:30      ✓ ACCEPT       │
│                                         │
│ Location: 40.7128, -74.0060             │
│ Notes: Traffic violation detected       │
│ Evidence: [View Media]                  │
│ Decision: Vehicle license plate...      │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│ 2026-05-04 at 16:45      ❌ REJECT      │
│                                         │
│ Location: 40.7614, -73.9776             │
│ Notes: Accident near intersection       │
│ Evidence: [View Media]                  │
│ Decision: Insufficient evidence         │
└─────────────────────────────────────────┘
```

---

## 🌈 Color Scheme

```
Primary Button (Location actions):
├─ Background: #007bff (Blue)
├─ Text: White
├─ Hover: Darker blue
└─ Disabled: Gray

Status Messages:
├─ Success: Green (✓)
├─ Error: Red (#d32f2f) (❌)
├─ Loading: Gray (⏳)
└─ Info: Blue (ℹ)

Badges:
├─ ACCEPT: Green
├─ REJECT: Red
├─ QUEUED: Orange
└─ PENDING: Blue

Map Container:
├─ Border: 1px #ddd
├─ Background: White
├─ Marker: Red pin (🚩)
└─ Border-radius: 8px
```

This is how your new location features will appear to users! 🎉
