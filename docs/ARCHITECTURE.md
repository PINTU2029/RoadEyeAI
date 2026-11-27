# AI-Powered Smart Traffic Management & Citizen Intelligence Platform

This document gives a production-oriented blueprint while preserving the existing `ai-engine` logic unchanged. The `client` app integrates only with backend APIs.

## 1) High-Level Architecture Diagram (Text)

```text
[Citizen Web (React+Vite, client/)]        [Admin Web (React+Vite, admin/)]
                 |                                      |
                 +-------------- HTTPS -----------------+
                                |
                                v
                    [API Gateway / Backend (Node+Express)]
                                |
               +----------------+----------------+
               |                |                |
               v                v                v
     [Auth + RBAC Service] [Report Service] [Traffic Intelligence Service]
               |                |                |
               v                v                v
      [Refresh Token Store] [BullMQ Queue]   [Alert Engine + Socket.io]
               |                |                |
               +--------+-------+----------------+
                        |
                        v
                   [MongoDB Cluster]
                        |
                        v
                  [Cloudflare R2]
                        |
                        v
         [AI Adapter Service -> Existing ai-engine API]
                        |
                        v
            Vehicle/Plate/OCR/Violation Inference
```

## 2) Step-by-Step System Flow

1. Citizen authenticates with email/phone + password.
2. Backend issues short-lived access token and HTTP-only refresh token.
3. Citizen uploads media to signed R2 URL.
4. Client submits report metadata + R2 object key to backend.
5. Backend enqueues report job (BullMQ).
6. Worker validates metadata (time window, location bounds, duplicate hash check).
7. Worker calls AI Adapter endpoint (not AI logic directly in client/backend domain code).
8. AI returns: violation type, confidence, plate text, bounding boxes.
9. Decision engine marks report as `ACCEPT`, `REJECT`, or `NEEDS_REVIEW`.
10. Trust score is recalculated for reporter.
11. Alerts service pushes area and route-based notifications.
12. Dashboard aggregates density, peak prediction, and accident-prone segments.

## 3) Backend Folder Structure

```text
server/
  src/
    app.js
    index.js
    config/
      env.js
      db.js
      redis.js
      r2.js
    modules/
      auth/
        auth.controller.js
        auth.service.js
        auth.routes.js
        auth.schema.js
      users/
        users.model.js
      reports/
        reports.controller.js
        reports.service.js
        reports.routes.js
        reports.model.js
      trust/
        trust.service.js
        trust.routes.js
        trust.model.js
      alerts/
        alerts.service.js
        alerts.routes.js
        alerts.model.js
      dashboard/
        dashboard.service.js
        dashboard.routes.js
      violations/
        violations.model.js
    integrations/
      ai/
        ai.adapter.js
      storage/
        r2.adapter.js
    jobs/
      queues.js
      report.processor.js
    middleware/
      auth.js
      rbac.js
      rateLimit.js
      auditLog.js
      validateRequest.js
```

## 4) API Design

### Auth

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/refresh`
- `POST /api/auth/logout`
- `POST /api/auth/verify-email`
- `POST /api/auth/forgot-password`
- `POST /api/auth/reset-password`
- `GET /api/auth/sessions`
- `DELETE /api/auth/sessions/:sessionId`

### Citizen Reports

- `POST /api/storage/r2/signed-upload`
- `POST /api/reports`
- `GET /api/reports/mine`
- `GET /api/reports/:id`

### Trust + Alerts + Dashboard

- `GET /api/trust/me`
- `GET /api/alerts`
- `PATCH /api/alerts/:id/read`
- `GET /api/dashboard/summary`
- `GET /api/dashboard/heatmap`
- `GET /api/dashboard/prediction`

### Moderator/Admin

- `GET /api/reports/review`
- `PATCH /api/reports/:id/decision`
- `GET /api/violations`

## 5) MongoDB Schema Design

### `users`

- `_id`, `email`, `phone`, `passwordHash`, `roles[]`
- `verification`: `{ emailVerified, phoneVerified }`
- `security`: `{ failedAttempts, lockUntil }`
- `sessions[]`: `{ deviceId, refreshTokenHash, expiresAt, revokedAt }`
- `profile`: `{ name, avatarUrl, locale }`

### `reports`

- `_id`, `reporterId`, `media`: `{ r2Key, type, sha256 }`
- `location`: `{ type: "Point", coordinates: [lng, lat] }`
- `eventTime`, `status`, `decisionReason`
- `aiResult`: `{ violationType, plate, confidence, boxes[] }`
- `validation`: `{ metadataOk, duplicateScore, geoFenceOk }`

### `violations`

- `_id`, `reportId`, `type`, `severity`, `plateMasked`, `plateRawEncrypted`
- `evidencePublicUrlMasked`, `evidencePrivateUrl`
- `officerAction`, `createdAt`

### `trustscores`

- `_id`, `userId`, `score`, `tier`
- `metrics`: `{ acceptedCount, rejectedCount, consistencyIndex }`
- `lastUpdatedAt`

### `alerts`

- `_id`, `type`, `severity`, `areaCode`, `message`, `meta`
- `targeting`: `{ userIds[], radiusKm, routePolyline }`
- `delivery`: `{ push, socket, sms }`
- `createdAt`, `expiresAt`

## 6) AI Integration Flow

1. Backend prepares `AIRequestDTO` with R2 media URL and metadata.
2. Adapter calls existing AI endpoint:
   - `POST /analyze/vehicle`
   - `POST /analyze/plate-ocr`
   - `POST /analyze/violation`
3. Adapter maps AI response into internal canonical schema.
4. Decision engine applies confidence + duplicate + metadata rules.
5. Final result is stored in `reports` and optionally promoted to `violations`.

**Do not modify AI internals.** Only adapter contracts are allowed.

## 7) Key Implementation Tips

- Keep access token TTL short (10-15 min), refresh token 7-30 days with rotation.
- Hash refresh tokens before storing (`sha256` + pepper).
- Use Redis-backed rate limiting on auth and report endpoints.
- Put heavy report processing in BullMQ workers.
- Use geospatial indexes for heatmaps and area alerts.
- Keep public evidence masked (faces + plates), private evidence encrypted.
- Use audit logs for login, role changes, decisions, session revocations.

## 8) Risks + Solutions

- **Fake/abusive reports**
  - Solution: duplicate hashing, EXIF checks, trust decay, moderator review queues.
- **High processing latency**
  - Solution: queue + async status polling + websocket progress events.
- **Auth token theft**
  - Solution: HTTP-only secure refresh cookies, device-bound sessions, anomaly detection.
- **Privacy non-compliance**
  - Solution: mandatory redaction pipeline before public access.
- **Model drift/false positives**
  - Solution: confidence thresholds per violation type and periodic human audits.

