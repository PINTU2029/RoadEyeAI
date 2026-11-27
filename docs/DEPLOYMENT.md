# Deployment Guide

This guide explains how to deploy the **Smart Traffic Management and Accident Prevention System** without using Docker.

## Architecture Overview
- **Frontend**: React (Vite) -> **Vercel**
- **Backend**: Node.js (Express) -> **Render**
- **AI Engine**: Python (YOLOv8) -> **DigitalOcean**

---

## 1. Backend Deployment (Render)

Render is ideal for the Node.js backend. It provides an easy way to host Express apps with automatic SSL.

### Steps:
1.  **Create a New Web Service**:
    -   Connect your GitHub repository.
    -   Set **Root Directory** to `server`.
    -   **Environment**: `Node`.
    -   **Build Command**: `npm install`.
    -   **Start Command**: `npm start`.
2.  **Environment Variables**:
    -   `PORT`: `4000` (or leave as default, Render handles ports automatically).
    -   `MONGO_URI`: Your MongoDB Atlas connection string (e.g., `mongodb+srv://...`).
    -   `CORS_ORIGIN`: Your Vercel frontend URL (e.g., `https://your-app.vercel.app`).
3.  **Database**:
    -   Use [MongoDB Atlas](https://www.mongodb.com/atlas/database) for a free hosted MongoDB instance.
    -   Ensure you whitelist `0.0.0.0/0` in Atlas Network Access or use Render's outbound IPs if available.

---

## 2. Frontend Deployment (Vercel)

Vercel is the best choice for Vite/React applications.

### Steps:
1.  **Create a New Project**:
    -   Connect your GitHub repository.
    -   Set **Root Directory** to `admin`.
    -   **Framework Preset**: `Vite`.
    -   **Build Command**: `npm run build`.
    -   **Output Directory**: `dist`.
2.  **Environment Variables**:
    -   `VITE_API_BASE`: The URL of your Render backend (e.g., `https://your-backend.onrender.com`).
3.  **Deploy**: Click "Deploy". Vercel will automatically provide a production URL.

---

## 3. AI Engine Deployment (DigitalOcean)

Since the AI engine requires heavy dependencies (OpenCV, PyTorch/YOLO) and is a long-running script, a **DigitalOcean Droplet** (Virtual Machine) is recommended for better control and performance.

### Steps:
1.  **Create a Droplet**:
    -   Choose **Ubuntu 22.04 LTS** or newer.
    -   Size: At least **2GB RAM** (YOLOv8 needs some memory).
2.  **Initial Setup**:
    -   SSH into your droplet: `ssh root@your_droplet_ip`.
    -   Update packages: `sudo apt update && sudo apt upgrade -y`.
    -   Install Python & Pip: `sudo apt install python3-pip python3-venv -y`.
3.  **Clone and Configure**:
    -   Clone your repo: `git clone <your-repo-url>`.
    -   Navigate to the AI engine: `cd smart-traffic-management-and-accident-prevention-system/ai-engine`.
    -   Create a virtual environment: `python3 -m venv venv && source venv/bin/activate`.
    - Install dependencies:
        ```bash
        # Option 1: Using pip (Standard)
        pip install ultralytics opencv-python-headless requests python-dotenv

        # Option 2: Using uv (Recommended for this project)
        curl -LsSf https://astral.sh/uv/install.sh | sh
        source $HOME/.cargo/env
        uv sync
        ```
    - *Note: `opencv-python-headless` is used instead of `opencv-python` to avoid GUI dependency issues on headless servers.*
4.  **Environment Variables**:
    Since the AI engine doesn't use `dotenv` by default, you should export these variables in your shell or use a tool like PM2 to inject them:
    ```bash
    export SERVER_BASE_URL=https://your-backend.onrender.com
    export YOLO_MODEL=yolov8n.pt
    export FRAME_SKIP=2
    ```
    Or add them to your PM2 ecosystem file if you use one.

5.  **Run with PM2 (Recommended)**:
    -   Install PM2 to keep the script running: `sudo apt install nodejs npm -y && sudo npm install -g pm2`.
    -   Start the engine:
        ```bash
        # If using standard venv:
        pm2 start src/main.py --name "ai-engine" --interpreter ./venv/bin/python3
        # If using uv:
        pm2 start "uv run src/main.py" --name "ai-engine"
        ```
    -   Ensure it restarts on boot: `pm2 save && pm2 startup`.

---

## 4. Cloudflare R2 Setup (For Citizen Report Uploads)

Cloudflare R2 is configured as an S3-compatible storage for storing citizen-submitted evidence (images/videos). This is **optional** but recommended for production.

### Prerequisites
- Cloudflare account with R2 enabled
- AWS SDK access (already in server dependencies)

### Steps

1. **Create R2 Bucket**:
   - Go to [Cloudflare Dashboard](https://dash.cloudflare.com/)
   - Navigate to **R2** > **Create bucket**
   - Name: `smart-traffic-evidence` (or any name you prefer)
   - Choose region closest to your deployment
   - Click **Create**

2. **Generate R2 API Token**:
   - In R2 Dashboard, go to **Settings** > **API Tokens**
   - Click **Create API token**
   - **Token name**: `smart-traffic-token`
   - **Permission**: Select **Edit** (allows upload)
   - **Bucket**: `smart-traffic-evidence`
   - **TTL**: Leave as default or set expiry
   - Click **Create API Token**
   - Save the credentials shown:
     - Account ID
     - Access Key ID
     - Secret Access Key

3. **Get Your Account ID & Endpoint**:
   - From the R2 Dashboard or API Token page, note your **Account ID** (format: `xxx...xxx`)
   - R2 Endpoint: `https://{account_id}.r2.cloudflarestorage.com`

4. **Create Public Subdomain (Optional but Recommended)**:
   - In R2 Settings, under **Public access**, click **Allow public access**
   - Create a **Public R2 URL** for your bucket
   - Example: `https://pub-xxxxxxx.r2.dev`
   - This allows public read-only access to uploaded files (citizens can view their evidence)

5. **Configure Server Environment**:
   Create/update `.env` in the `server` folder:
   ```env
   R2_ENDPOINT=https://{account_id}.r2.cloudflarestorage.com
   R2_BUCKET=smart-traffic-evidence
   R2_ACCESS_KEY_ID={your_access_key_id}
   R2_SECRET_ACCESS_KEY={your_secret_access_key}
   R2_PUBLIC_BASE_URL=https://pub-xxxxxxx.r2.dev
   R2_SIGNED_URL_TTL_SECONDS=900
   ```

6. **Verify Integration**:
   - Start the backend: `cd server && pnpm dev`
   - Test with cURL:
     ```bash
     curl -X POST http://localhost:4000/api/storage/r2/signed-upload \
       -H "Content-Type: application/json" \
       -H "Authorization: Bearer {your_test_token}" \
       -d '{"contentType": "image/jpeg", "extension": "jpg"}'
     ```
   - Should return a signed upload URL and key

7. **Client Verification**:
   - Open the admin/client app and navigate to **Citizen Reporting** page
   - Select an image/video, fill in location and time
   - Submit - it should upload to R2 and show success message

### What Happens Behind the Scenes

1. **Client requests signed URL**:
   ```
   POST /api/storage/r2/signed-upload
   Body: { contentType: "image/jpeg", extension: "jpg" }
   Response: { key, uploadUrl, publicUrl, expiresIn, method }
   ```

2. **Client uploads file directly to R2**:
   ```
   PUT {uploadUrl}
   Headers: Content-Type: image/jpeg
   Body: binary file data
   ```
   (No server involvement - faster upload, better security)

3. **Client submits report with media key**:
   ```
   POST /api/reports
   Body: {
     latitude, longitude, eventTime, notes,
     mediaKey: "citizen/{userId}/2026/05/05/uuid.jpg",
     metadata: { source: "citizen-web", ... }
   }
   ```

4. **Server resolves public URL** from media key using `R2_PUBLIC_BASE_URL`:
   ```
   Public URL: https://pub-xxxxxxx.r2.dev/citizen/{userId}/2026/05/05/uuid.jpg
   ```

5. **AI Engine processes** the media from public URL when analyzing reports

### Troubleshooting

**Issue**: "R2 is not configured"
- **Solution**: Verify all R2_* environment variables are set in server `.env`

**Issue**: "Signed upload request fails"
- **Solution**: Check that `R2_ACCESS_KEY_ID` and `R2_SECRET_ACCESS_KEY` are correct
- Check that API token has **Edit** permission on the bucket

**Issue**: "Upload to R2 fails with 403 Forbidden"
- **Solution**: Verify credentials have proper permissions
- Ensure bucket name in env matches actual bucket name

**Issue**: "Media URL in reports is empty"
- **Solution**: Set `R2_PUBLIC_BASE_URL` in server `.env`
- Ensure bucket has public read access enabled

**Issue**: "File uploaded but AI engine can't process it"
- **Solution**: Verify the public URL is actually accessible:
  ```bash
  curl -I https://pub-xxxxxxx.r2.dev/citizen/...
  ```
  Should return 200, not 403

### Cost Optimization

- R2 pricing: **$0.015/GB stored**, **$0.04/million read operations**, **free uploads**
- For a hackathon: costs are negligible
- To reduce further:
  - Set reports to auto-delete after 30 days using lifecycle rules
  - In R2 Settings > **Lifecycle rules**, create a rule to delete objects older than 30 days

---

## Summary of URLs to Sync
| Service | Environment Variable | Value |
| :--- | :--- | :--- |
| **Frontend** | `VITE_API_BASE` | Render Backend URL |
| **Backend** | `CORS_ORIGIN` | Vercel Frontend URL |
| **AI Engine** | `SERVER_BASE_URL` | Render Backend URL |

## Notes
- **Webcam Access**: Deploying to a remote server means the `webcam` source type in `ai-engine` will try to access the *server's* camera (if any). For production, use `url` or `upload` sources.
- **Performance**: If processing is slow on DigitalOcean, consider a Droplet with more CPU/RAM or a GPU-enabled instance.
