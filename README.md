<p align="center">
  <img src="client/assets/icon.png" alt="RoadEye.AI logo" width="160" />
</p>

# RoadEye.AI | AI-Powered Smart Traffic Management & Accident Prevention System


<div align="center">

[![Architecture: Monorepo](https://img.shields.io/badge/Architecture-Monorepo-blueviolet?style=for-the-badge&logo=structure)](#)
[![Node.js](https://img.shields.io/badge/Node.js-22.22.3-68A063?style=for-the-badge&logo=node.js&logoColor=white)](#)
[![pnpm](https://img.shields.io/badge/pnpm-11.3.0-F69220?style=for-the-badge&logo=pnpm&logoColor=white)](#)
[![Python](https://img.shields.io/badge/Python-3.12.11-3776AB?style=for-the-badge&logo=python&logoColor=white)](#)
[![Python UV](https://img.shields.io/badge/uv-0.9.26-de5b4c?style=for-the-badge&logo=python&logoColor=white)](#)
[![AI: Custom 6 trained models](https://img.shields.io/badge/AI-Custom_6_Trained_Models-FF6F61?style=for-the-badge&logo=google-ai&logoColor=white)](#)
[![OpenCV](https://img.shields.io/badge/OpenCV-4.10.0.84-5C3EE8?style=for-the-badge&logo=opencv&logoColor=white)](#)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](#)
[![Cloudflare R2](https://img.shields.io/badge/Cloudflare_R2-S3--Compatible-F38020?style=for-the-badge&logo=cloudflare&logoColor=white)](#)
[![Capacitor](https://img.shields.io/badge/Capacitor-^6.2.1-119EFF?style=for-the-badge&logo=capacitor&logoColor=white)](#)
[![Socket.io](https://img.shields.io/badge/Socket.io-^4.7.5-010101?style=for-the-badge&logo=socket.io&logoColor=white)](#)
[![Google Maps](https://img.shields.io/badge/Google_Maps-Google_Cloud_API-4285F4?style=for-the-badge&logo=google-maps&logoColor=white)](#)  
[![Deploy AI Engine](https://github.com/ritaban06/smart-traffic-management-and-accident-prevention-system/actions/workflows/deploy-ai-engine.yml/badge.svg)](https://github.com/ritaban06/smart-traffic-management-and-accident-prevention-system/actions/workflows/deploy-ai-engine.yml)

</div>

---

A production-style, high-performance monorepo-based hackathon MVP designed to orchestrate next-generation urban traffic flow and citizen incident reports. The system blends real-time OpenCV-based deep learning analytics, predictive machine learning forecasting, cloud-optimized direct-to-bucket storage, real-time WebSocket dashboard controls, and an interactive geolocation pipeline into a cohesive, production-grade architecture.

### 🌐 Live Deployments
* **Citizen Web Portal:** [Click here](https://smart-traffic-ten-indol.vercel.app)
* **Admin Command Dashboard:** [Click here](https://admin-traffic-management-system.vercel.app)
* **Models + Datasets:** [Hugging Face Hub](https://huggingface.co/ritaban06/ai-traffic)

> [!NOTE]
> The DigitalOcean AI server, and Cloudflare R2 bucket are currently turned off.

---

## 🗺️ System Design & Data Flow

```text
       [ Citizen Web & Mobile Client ]           [ Authority Admin Dashboard ]
        (Capacitor / React + Vite)                (React + Vite Command Portal)
                     |                                         |
             Direct R2 Uploads                            WebSockets
           (Pre-Signed JWT Urls)                       (Socket.io Feeds)
                     |                                         |
                     v                                         v
         +-------------------------------------------------------------+
         |              Express.js API Gateway & Controllers           |
         +-------------------------------------------------------------+
               |                       |                        |
        Job Scheduling           Write Analytics         Cache & Event Ingest
         (BullMQ Queue)        (MongoDB Cluster)         (Memory / Redis PubSub)
               |                       |                        |
               v                       v                        v
         +-----------+           +-----------+            +-------------+
         | Cloudflare|           |  MongoDB  |            |   Socket    |
         | R2 Bucket |           | Database  |            | Server.io   |
         +-----------+           +-----------+            +-------------+
               ^                       ^                        ^
               |                       |                        |
         Media Polling          Telemetry Feeds            Live Frames
               |                       |                        |
               +-----------------------+------------------------+
                                       |
                                       v
                     +-----------------------------------+
                     |      CV AI Engine Pipeline        |
                     |  - YOLOv8 Tracking (ByteTrack)   |
                     |  - License Plate Model (HF Hub)   |
                     |  - Tesseract OCR Extraction       |
                     |  - ML Traffic Predictor (pkl)     |
                     +-----------------------------------+
```

---

## ✨ Primary Core Features

* **📷 Unified Deep Learning Computer Vision Pipeline (`ai-engine/`)**
  * **Real-time Detection & Tracking**: Tracks vehicle coordinates across frames using YOLOv8 models combined with ByteTrack tracking logic.
  * **Lane-Based Partitioning**: Classifies traffic density dynamically into `LOW`, `MEDIUM`, or `HIGH` categories per-lane.
  * **Priority Signals**: Automatically alerts the system when an emergency vehicle (ambulance, police car, fire engine) is detected, prompting green-signal prioritization.
  * **Accident Risk Detection**: Runs predictive sudden-stop heuristics by tracking clustering anomalies in consecutive history arrays.

* **🔍 License Plate Recognition & OCR Engine**
  * Automated license plate localization using a specialized, second-stage YOLO model downloaded securely from Hugging Face Hub (with fallback support).
  * High-fidelity, localized text extraction using Tesseract OCR, featuring adaptive binarization, Otsu's thresholding, and morphological filtering to maximize character accuracy.

* **📉 Machine Learning Traffic Forecasting**
  * Uses a trained `joblib` Scikit-Learn predictive engine (`traffic_model.pkl`) to forecast incoming vehicle volumes using rolling averages, peak hours, regional parameters (e.g. Kolkata Central, Salt Lake), weather factors, and trigonometric time representations (sine/cosine hour embeddings).

* **🗺️ Multi-Input Location Geocoding Mapping (`client/`)**
  * **🎯 One-Click GPS Auto-Detect**: Instantly gets the citizen's precise coordinate location.
  * **🔍 Google Maps Address Geocoder**: Allows users to type natural addresses and automatically resolve coordinate mappings.
  * **🗺️ Interactive Pinpointer**: Drag-and-drop marker selection on an embedded Google Map.
  * *Fully integrated into `ReportPage.jsx` with automatic mobile responsiveness.*

* **☁️ Cloud-Optimized signed R2 Storage (`server/` + `client/`)**
  * Cloudflare R2 bucket integration. The client requests secure, cryptographically-signed JWT URLs, uploading heavy photos/videos direct-to-bucket, completely eliminating server memory bottlenecks.

* **📡 Authority Command dashboard Control Tower (`admin/`)**
  * Dynamic WebSocket links using `Socket.io` reflecting live framerate feeds, active violation indicators, emergency alerts, signal adjustments, and real-time MongoDB tracking metrics.

---

## 📦 Repository Component Tour

| Component | Technical Stack | Primary Role |
| :--- | :--- | :--- |
| **[`admin/`](./admin)** | React, Vite, Tailwind/CSS, Socket.io-client, React Router | Central interface for traffic authorities. Provides live WebSocket streams, manual signals override, and comprehensive logs. |
| **[`client/`](./client)** | React, Vite, Capacitor Core/Android, Google Maps JS, Google Auth | Citizen portal. Supports multi-faceted report uploads (GPS/Google Maps geocoding), incident tracking, trust-tier meters, and light/dark theme profiles. |
| **[`server/`](./server)** | Node.js, Express, Socket.io, Mongoose, Multer, Cloudflare AWS-SDK | Core API Gateway. Coordinates authentication, session tokens, secure R2 pre-signed uploads, Mongo collections, and Socket.io broadcasts. |
| **[`ai-engine/`](./ai-engine)** | Python 3.11+, OpenCV, Ultralytics YOLOv8, Tesseract, pandas, uv | Inference worker. Polls sources, tracks vehicles, executes plate OCR, estimates sudden-stop crash alerts, and pushes frame analytics. |
| **[`docs/`](./docs)** | Markdown Documentation | Complete collection of blueprint specs, location features guide, R2 setup guides, and production deployment sheets. |
| **[`scripts/`](./scripts)** | PowerShell automation (`setup.ps1`) | Setup runner for Windows. Self-installs node/pnpm/mongo/uv, downloads secrets, and spawns parallel run terminals. |

---

## 🛠️ Prerequisites

* **Node.js** v20+
* **pnpm** v9+
* **Python** v3.11+
* **uv** (high-speed Python dependency synchronizer)
* **MongoDB** (Local instance or MongoDB Atlas Connection String)
* **Tesseract OCR** (for license plate character recognition)

---

## 🔑 Environment Configuration

Before launching the services, instantiate the environment configuration templates.

### 1. Server Gateway (`server/.env`)
```bash
cp server/.env.example server/.env
```
Key configurations inside `server/.env`:
* `MONGO_URI`: MongoDB connection string (`mongodb://127.0.0.1:27017/smart_traffic` or Atlas URI)
* `PORT`: Default server port (`4000`)
* `CORS_ORIGIN_ADMIN` & `CORS_ORIGIN_CLIENT`: Frontend origins for CORS validation
* **Google OAuth Mobile Flow**: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `MOBILE_OAUTH_APP_REDIRECT_URI`
* **Cloudflare R2 Storage**: `R2_ENDPOINT`, `R2_BUCKET`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_PUBLIC_BASE_URL`

### 2. AI Engine (`ai-engine/.env`)
```bash
cp ai-engine/.env.example ai-engine/.env
```
Key configurations inside `ai-engine/.env`:
* `SERVER_BASE_URL`: Ingest API url (`http://localhost:4000`)
* `YOLO_MODEL`: Main CV model weights (`yolov8n.pt`)
* `PLATE_MODEL_REPO` & `PLATE_MODEL_FILENAME`: Custom YOLO plate model repo on Hugging Face Hub (with `HF_TOKEN`)
* `TESSERACT_CMD`: Full system path to the Tesseract binary (e.g. `C:\Program Files\Tesseract-OCR\tesseract.exe` on Windows)

### 3. Citizen App (`client/.env`)
```bash
cp client/.env.example client/.env
```
Key configurations inside `client/.env`:
* `VITE_API_BASE_URL`: Back-end endpoint (`http://localhost:4000/api`)
* `VITE_SOCKET_URL`: WS server link (`http://localhost:4000`)
* `VITE_GOOGLE_MAPS_API_KEY`: Google Cloud Maps Platform credentials

### 4. Admin Portal (`admin/.env`)
```bash
cp admin/.env.example admin/.env
```
Key configurations inside `admin/.env`:
* `VITE_API_BASE_URL`: Back-end gateway (`http://localhost:4000`)

---

## ⚡ Setup & Run Instructions

Choose between the automated runner script or manual split-terminal commands.

### Option A: Automated PowerShell Setup (Recommended for Windows)

A highly automated Powershell orchestration script is located in `scripts/setup.ps1`.
It automatically checks for software prerequisites, installs missing global CLI tools, verifies and initializes local MongoDB services, downloads custom configuration credentials, triggers `pnpm install`, syncs `uv` environments, and spawns split runtime windows.

1. Configure execution bypass rules:
   ```powershell
   Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy Bypass -Force
   ```
2. Execute the runner:
   ```powershell
   powershell ./scripts/setup.ps1
   ```

---

### Option B: Manual Cross-Platform Startup (Mac/Linux/Windows Command Prompt)

Follow these structured instructions to boot the system components manually.

#### Step 1: Install Dependencies
From the repository root directory, trigger global dependency installs for Node workspaces and Python Virtual environments:
```bash
# Install node packages
pnpm install

# Initialize Python Virtual Env and sync YOLO/Tesseract dependencies
cd ai-engine
uv sync
cd ..
```

#### Step 2: Boot Services (3 Split Terminals)

* **Terminal 1: Computer Vision AI Engine**
  ```bash
  pnpm dev:ai
  ```
* **Terminal 2: Admin Panel + Client Panel + Server**
  ```bash
  pnpm dev
  ```

---

## 📱 Android Capacitor packaging

The Citizen React app includes high-performance Capacitor support to compile directly into a native Android `.apk`.

1. Configure mobile OAuth redirect bindings in `client/.env` and `server/.env` matching the custom Android protocol schema:
   * Redirect URL scheme: `com.smarttraffic.client://auth/callback`
2. Compile resources and package web builds into native assets:
   ```bash
   cd client
   pnpm build:android
   ```
3. Boot Android Studio to review, debug, and publish:
   ```bash
   pnpm android:open
   ```

---

## 📡 API Reference Index

### Authentication
* `POST /api/auth/register` — Standard email registration
* `POST /api/auth/login` — Standard login (issues short-lived JWT and HTTP-Only refresh token cookies)
* `POST /api/auth/google/mobile/start` — Initializes mobile OAuth flow
* `POST /api/auth/google/mobile/exchange` — Exchanges auth codes for device tokens

### Citizen Reporting & Uploads
* `POST /api/storage/r2/signed-upload` — Requests S3-compatible pre-signed URLs from Cloudflare
* `POST /api/reports` — Commits citizen report coordinates, R2 media keys, and EXIF telemetry
* `GET /api/reports/mine` — Fetches reporting logs for the current session user

### AI Engine Ingestion
* `POST /api/ingest/frame-analysis` — Telemetry route called by the AI Engine for live frame analytics
* `GET /api/sources/active` — Active stream configuration mapping
* `GET /api/sources/jobs/next` — Job queue polling route for headless analysis workers

---

## 📊 Computer Vision Ingestion Telemetry Contract

The JSON payload structure submitted by the `ai-engine` to the Express ingestion gateway matches the following interface:

```json
{
  "source": {
    "type": "upload | url | webcam",
    "value": "source_identifier_string"
  },
  "vehicleCounts": {
    "total": 12,
    "byClass": {
      "car": 7,
      "bus": 1,
      "truck": 2,
      "motorcycle": 2
    },
    "byLane": {
      "lane_1": 4,
      "lane_2": 3,
      "lane_3": 5
    }
  },
  "prediction": 14.28,
  "licensePlates": [
    {
      "text": "WB02F1234",
      "confidence": 0.892,
      "bbox": [102.3, 240.1, 205.8, 280.4]
    }
  ],
  "density": {
    "level": "MEDIUM",
    "score": 12
  },
  "emergencyDetected": false,
  "violations": 2,
  "alerts": [
    {
      "type": "VIOLATION",
      "severity": "medium",
      "message": "2 new traffic violation(s) detected"
    }
  ],
  "fps": 28.45,
  "timestamp": "2026-05-26T19:40:00Z",
  "frame": "data:image/jpeg;base64,/9j/4AAQSkZJRg..."
}
```

---

## 🗺️ Live Production Deployments Reference

For advanced details regarding hosting configurations on PaaS networks:
* **Front-end Deployments (React/Vite)**: Instantiated on [Vercel](https://vercel.com) using standard framework presets.
* **Server Infrastructure (Node/Express)**: Powered by [Render](https://render.com) instance configurations.
* **AI Computer Vision Worker**: Standard Linux [DigitalOcean Droplet](https://digitalocean.com) backed by PM2 process persistence.
* *Review [`docs/DEPLOYMENT.md`](./docs/DEPLOYMENT.md) for step-by-step web configuration guides.*

---

## ⚙️ Core Troubleshooting & FAQ

* **YOLO Initialization Hangs**: During the first system startup, YOLO downloads model weights (such as `yolov8n.pt`) automatically. Ensure your environment has reliable internet connectivity.
* **Tesseract Error**: If character extraction results fail or raise console errors, confirm your `TESSERACT_CMD` environment path inside `ai-engine/.env` directly targets the executable, not the directory.
* **Camera / Webcam Failure**: If using webcam streams locally on Windows/Linux, verify webcam indexes inside `ai-engine/src/main.py` matches your hardware device mapping (defaults to webcam index `1`).
* **MongoDB Warnings**: The application successfully bypasses database writes if MongoDB is down, storing ephemeral analytics in memory, meaning local MongoDB configuration is optional for quick evaluation.

---

## 📚 Complete Documentation Index

For exhaustive technical blueprints, setup guidelines, or manual verification steps, navigate through our index:

* 🗺️ **[LOCATION_QUICKSTART.md](./docs/LOCATION_QUICKSTART.md)** — 5-minute geolocation setup.
* 🛡️ **[R2_SETUP_GUIDE.md](./docs/R2_SETUP_GUIDE.md)** — Complete Cloudflare R2 bucket setup guide.
* 🏗️ **[ARCHITECTURE.md](./docs/ARCHITECTURE.md)** — Core backend, worker, and schema blueprinting details.
* 🚀 **[DEPLOYMENT.md](./docs/DEPLOYMENT.md)** — Production hosting instructions without Docker.
* 📖 **[DOCUMENTATION_INDEX.md](./docs/DOCUMENTATION_INDEX.md)** — Complete reference map of all features.

---

