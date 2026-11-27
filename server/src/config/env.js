import dotenv from "dotenv";

dotenv.config();

const defaultCorsOrigins = [
  "http://localhost:5173",
  "http://localhost:5174",
  "https://localhost",
  "capacitor://localhost",
];
const legacyCorsOrigins = (process.env.CORS_ORIGIN || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

export const env = {
  port: Number(process.env.PORT || 4000),
  corsOrigins: Array.from(
    new Set([
      ...defaultCorsOrigins,
      ...legacyCorsOrigins,
    process.env.CORS_ORIGIN_ADMIN,
    process.env.CORS_ORIGIN_CLIENT,
    ].filter(Boolean))
  ),
  mongoUri: process.env.MONGO_URI || "mongodb://127.0.0.1:27017/smart_traffic",
  accessTokenTtl: process.env.ACCESS_TOKEN_TTL || "1d",
  refreshTokenTtl: process.env.REFRESH_TOKEN_TTL || "7d",
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET || "dev-access-secret-change-in-production",
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || "dev-refresh-secret-change-in-production",
  refreshTokenPepper: process.env.REFRESH_TOKEN_PEPPER || "dev-refresh-token-pepper",
  refreshCookieName: process.env.REFRESH_COOKIE_NAME || "refreshToken",
  authLockMinutes: Number(process.env.AUTH_LOCK_MINUTES || 15),
  authMaxFailedAttempts: Number(process.env.AUTH_MAX_FAILED_ATTEMPTS || 5),
  bcryptRounds: Number(process.env.BCRYPT_ROUNDS || 10),
  redisUrl: process.env.REDIS_URL || "",
  aiAdapterUrl: process.env.AI_ADAPTER_URL || "",
  r2Endpoint: process.env.R2_ENDPOINT || "",
  r2Bucket: process.env.R2_BUCKET || "",
  r2AccessKeyId: process.env.R2_ACCESS_KEY_ID || "",
  r2SecretAccessKey: process.env.R2_SECRET_ACCESS_KEY || "",
  r2PublicBaseUrl: process.env.R2_PUBLIC_BASE_URL || "",
  r2SignedUrlTtlSeconds: Number(process.env.R2_SIGNED_URL_TTL_SECONDS || 900),
  googleClientId: process.env.GOOGLE_CLIENT_ID || "",
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
  googleOauthRedirectUri: process.env.GOOGLE_OAUTH_REDIRECT_URI || "",
  mobileOAuthAppRedirectUri:
    process.env.MOBILE_OAUTH_APP_REDIRECT_URI || "com.smarttraffic.client://auth/callback",
  mobileOAuthAllowedRedirectPrefix:
    process.env.MOBILE_OAUTH_ALLOWED_REDIRECT_PREFIX || "com.smarttraffic.client://",
};
