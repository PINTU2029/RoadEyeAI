# Cloudflare R2 Setup Guide

Complete step-by-step guide for setting up Cloudflare R2 for citizen-submitted evidence uploads.

## What is R2?

Cloudflare R2 is an S3-compatible object storage service. We use it for:
- Storing citizen-submitted traffic violation evidence (images/videos)
- Direct browser-to-cloud uploads (faster, no server load)
- Public access URLs for evidence display
- Long-term archival of traffic data

## Prerequisites

- Cloudflare account (free tier works)
- R2 subscription ($0.015/GB/month storage + operations costs)

## Step-by-Step Setup

### Step 1: Create a Cloudflare Account & Enable R2

1. Go to [Cloudflare Dashboard](https://dash.cloudflare.com)
2. Sign up if you don't have an account
3. In the left sidebar, click **R2**
4. Click **Get Started** if first time
5. Accept the terms

### Step 2: Create an R2 Bucket

1. Click **Create bucket**
2. **Bucket name**: `smart-traffic-evidence`
3. **Region**: Choose the region closest to your deployment
4. Leave other settings as default
5. Click **Create bucket**

### Step 3: Generate API Credentials

1. In R2, go to **Settings** > **API Tokens** (left sidebar, under "Configuration")
2. Click **Create API token**
3. Fill in:
   - **Token name**: `smart-traffic-app`
   - **Permission**: Select **Edit** (allows both read and write)
   - **Bucket**: Select `smart-traffic-evidence`
   - **Object prefix**: Leave empty (access to all objects)
   - **TTL**: Leave as default (no expiration)
4. Click **Create API token**
5. **IMPORTANT**: Copy and save all three values:
   ```
   Account ID: xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
   Access Key ID: xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
   Secret Access Key: xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
   ```

### Step 4: Enable Public Access (Optional but Recommended)

Public access allows citizens to view their uploaded evidence via public URLs.

1. In R2, click your bucket name: `smart-traffic-evidence`
2. Go to **Settings** tab
3. Under **Public access**, toggle **Allow public access** ON
4. Click **Create public R2 URL**
5. Copy the public URL (format: `https://pub-xxxxxxxxxxxx.r2.dev`)

### Step 5: Get Your Endpoint URL

The endpoint URL is used to upload files to R2. Format:

```
https://{account_id}.r2.cloudflarestorage.com
```

Example:
```
https://a1b2c3d4e5f6g7h8.r2.cloudflarestorage.com
```

### Step 6: Configure the Application

#### Backend Configuration (`server/.env`)

Create or update `server/.env`:

```bash
# Cloudflare R2 Configuration
R2_ENDPOINT=https://YOUR_ACCOUNT_ID.r2.cloudflarestorage.com
R2_BUCKET=smart-traffic-evidence
R2_ACCESS_KEY_ID=YOUR_ACCESS_KEY_ID
R2_SECRET_ACCESS_KEY=YOUR_SECRET_ACCESS_KEY
R2_PUBLIC_BASE_URL=https://pub-YOUR_RANDOM_ID.r2.dev
R2_SIGNED_URL_TTL_SECONDS=900
```

Replace placeholders with actual values from Step 3 and Step 4.

#### Example .env Content:

```env
PORT=4000
CORS_ORIGIN_ADMIN=http://localhost:5173
CORS_ORIGIN_CLIENT=http://localhost:5174
MONGO_URI=mongodb://127.0.0.1:27017/smart_traffic

# R2 Configuration
R2_ENDPOINT=https://a1b2c3d4e5f6g7h8.r2.cloudflarestorage.com
R2_BUCKET=smart-traffic-evidence
R2_ACCESS_KEY_ID=1234567890abcdef1234567890abcdef
R2_SECRET_ACCESS_KEY=abcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890
R2_PUBLIC_BASE_URL=https://pub-a1b2c3d4e5.r2.dev
```

## Verification

### Method 1: Check Health Status

```bash
curl http://localhost:4000/api/health
```

Expected response:
```json
{
  "ok": true,
  "service": "smart-traffic-server",
  "config": {
    "mongoUri": "configured",
    "r2": "configured"
  }
}
```

### Method 2: Check R2 Status

```bash
curl http://localhost:4000/api/storage/r2/status
```

Expected response:
```json
{
  "data": {
    "configured": true,
    "hasPublicUrl": true,
    "diagnostics": {
      "r2_endpoint": "✓ set",
      "r2_bucket": "✓ set",
      "r2_access_key_id": "✓ set",
      "r2_secret_access_key": "✓ set",
      "r2_public_base_url": "✓ https://pub-xxxx.r2.dev"
    },
    "message": "R2 is fully configured and ready to use"
  }
}
```

### Method 3: Test Upload

Get a signed URL:

```bash
curl -X POST http://localhost:4000/api/storage/r2/signed-upload \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TEST_TOKEN" \
  -d '{"contentType": "image/jpeg", "extension": "jpg"}'
```

Expected response:
```json
{
  "data": {
    "key": "citizen/user-id/2026/05/05/uuid.jpg",
    "uploadUrl": "https://a1b2c3d4e5f6g7h8.r2.cloudflarestorage.com/...",
    "publicUrl": "https://pub-xxxx.r2.dev/citizen/user-id/2026/05/05/uuid.jpg",
    "expiresIn": 900,
    "method": "PUT"
  }
}
```

## Troubleshooting

### "R2 is not configured"

**Error**: `/api/storage/r2/signed-upload` returns 503 with "R2 is not configured"

**Solution**:
1. Check `server/.env` has all R2_* variables
2. Verify values are not empty
3. Restart the server: `cd server && pnpm dev`
4. Check `/api/storage/r2/status` for which variables are missing

### "Access Denied" or "403 Forbidden"

**Error**: Signed upload fails with 403 when uploading file to R2

**Solution**:
1. Verify API token was created with **Edit** permission (not Read-only)
2. Verify token is assigned to the `smart-traffic-evidence` bucket
3. Generate a new API token if unsure
4. Update `R2_ACCESS_KEY_ID` and `R2_SECRET_ACCESS_KEY` in .env

### "Invalid bucket" or "404 Not Found"

**Error**: Upload fails with bucket not found

**Solution**:
1. Verify bucket name matches exactly (case-sensitive)
2. Verify bucket was created in R2 dashboard
3. Check `R2_BUCKET` in .env matches the bucket name

### Media URLs are empty in reports

**Error**: Citizens can submit reports but media URLs are blank

**Solution**:
1. Set `R2_PUBLIC_BASE_URL` in server/.env
2. Ensure bucket public access is enabled in R2 dashboard
3. Restart server
4. Test new report upload

### File uploads but AI engine can't process

**Error**: Report is created with media URL but AI processing fails

**Solution**:
1. Test public URL is accessible:
   ```bash
   curl -I "https://pub-xxxx.r2.dev/citizen/..."
   ```
   Should return 200, not 403

2. If 403: Enable public access on bucket and create public URL

3. If timeout: AI engine may not have internet access or R2 endpoint is slow

## Cost Optimization

R2 pricing (as of 2026):
- **Storage**: $0.015/GB/month
- **Read operations**: $0.04 per million
- **Write operations**: FREE
- **Upload bandwidth**: FREE

For a typical hackathon with 100 reports/day at ~5MB each:
- **Monthly storage**: (100 × 5MB × 30 days) / 1024 = ~14.6 GB = **$0.22**
- **Monthly operations**: ~3,000 reads = **negligible**
- **Total**: **~$0.25/month** (minimal)

### Auto-delete old reports

To reduce storage costs, configure lifecycle rules:

1. Go to your bucket in R2 Dashboard
2. **Settings** > **Lifecycle rules** > **Create rule**
3. **Rule name**: `auto-delete-old-reports`
4. **Action**: Delete objects
5. **Days since creation**: 30
6. Click **Save**

This deletes reports older than 30 days automatically.

## Security Best Practices

1. **Never commit .env to git** - Already in `.gitignore`
2. **Use dedicated API token** - Don't use account-level credentials
3. **Limit token scope** - Create tokens for specific buckets only
4. **Rotate tokens regularly** - Generate new tokens every 90 days
5. **Monitor costs** - Set up Cloudflare billing alerts
6. **Restrict public access** - Only enable if needed for viewing evidence

## FAQ

**Q: Can I use AWS S3 instead of R2?**
A: Yes, the code uses S3-compatible API. Update endpoints and credentials.

**Q: What file types are supported?**
A: Images (JPG, PNG, WebP) and videos (MP4, MOV, AVI, MKV) - enforced by browser `accept` attribute.

**Q: How long are signed URLs valid?**
A: Default 900 seconds (15 minutes) - configurable via `R2_SIGNED_URL_TTL_SECONDS`.

**Q: Can I disable R2 and just use the backend?**
A: Yes, but citizen uploads will fail. You can still use the system for video sources (webcam, URL, upload).

**Q: How do I backup my R2 data?**
A: Use `aws s3 sync` to S3 or use Cloudflare's API for exports.

## Next Steps

1. ✅ Create R2 bucket
2. ✅ Generate API token
3. ✅ Enable public access
4. ✅ Configure .env
5. ✅ Verify with health check
6. 📝 Test citizen upload in app
7. 📝 Monitor costs in Cloudflare dashboard
8. 📝 (Optional) Set up lifecycle rules

Once verified, citizen reports will flow:
```
Citizen Upload → Browser Direct to R2 → Server stores mediaKey → AI processes from R2 → Public URL in Reports
```
