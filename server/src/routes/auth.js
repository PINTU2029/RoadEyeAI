import bcrypt from "bcryptjs";
import crypto from "crypto";
import { OAuth2Client } from "google-auth-library";
import rateLimit from "express-rate-limit";
import { Router } from "express";
import { env } from "../config/env.js";
import { AuthAuditLog } from "../models/AuthAuditLog.js";
import { AuthSession } from "../models/AuthSession.js";
import { User } from "../models/User.js";
import {
  generateJti,
  hashRefreshToken,
  refreshTtlSeconds,
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
} from "../services/tokenService.js";

const router = Router();
const mobileOAuthCodeStore = new Map();
const authLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "too many auth requests, please retry later" },
});

function normalizeMobileRedirectUri(candidate) {
  const fallback = env.mobileOAuthAppRedirectUri;
  if (!candidate) return fallback;
  return String(candidate).trim();
}

function isAllowedMobileRedirectUri(candidate) {
  if (!candidate) return false;
  return candidate.startsWith(env.mobileOAuthAllowedRedirectPrefix);
}

function encodeMobileState(payload) {
  return Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
}

function decodeMobileState(value) {
  try {
    const decoded = Buffer.from(String(value || ""), "base64url").toString("utf8");
    return JSON.parse(decoded);
  } catch {
    return null;
  }
}

function createMobileOAuthClient() {
  return new OAuth2Client(
    env.googleClientId,
    env.googleClientSecret,
    env.googleOauthRedirectUri
  );
}

function canUseMobileGoogleOAuth() {
  return Boolean(env.googleClientId && env.googleClientSecret && env.googleOauthRedirectUri);
}

function getClientMeta(req) {
  return {
    ip: req.ip || "",
    userAgent: req.headers["user-agent"] || "",
  };
}

function toPublicUser(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.roles?.[0] || "Citizen",
    roles: user.roles || ["Citizen"],
  };
}

function setRefreshCookie(res, refreshToken) {
  const isProduction = process.env.NODE_ENV === "production";
  res.cookie(env.refreshCookieName, refreshToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    maxAge: refreshTtlSeconds * 1000,
  });
}

function clearRefreshCookie(res) {
  const isProduction = process.env.NODE_ENV === "production";
  res.clearCookie(env.refreshCookieName, {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
  });
}

async function writeAuditLog({ action, status, userId = null, email = "", req, metadata = {} }) {
  try {
    const client = getClientMeta(req);
    await AuthAuditLog.create({
      userId,
      action,
      status,
      email,
      ip: client.ip,
      userAgent: client.userAgent,
      metadata,
    });
  } catch {
    // ignore audit failures
  }
}

async function seedDemoUsers() {
  const existingCitizen = await User.findOne({ email: "citizen@example.com" }).select("_id").lean();
  if (!existingCitizen) {
    await User.create({
      name: "Demo Citizen",
      email: "citizen@example.com",
      passwordHash: await bcrypt.hash("StrongPass@123", env.bcryptRounds),
      roles: ["Citizen"],
      verification: { emailVerified: true, phoneVerified: false },
    });
  }

  const existingAdmin = await User.findOne({ email: "admin@example.com" }).select("_id").lean();
  if (!existingAdmin) {
    await User.create({
      name: "Demo Admin",
      email: "admin@example.com",
      passwordHash: await bcrypt.hash("AdminPass@123", env.bcryptRounds),
      roles: ["Admin"],
      verification: { emailVerified: true, phoneVerified: false },
    });
  }
}

async function createTokenPair(user, req) {
  const jti = generateJti();
  const expiresAt = new Date(Date.now() + refreshTtlSeconds * 1000);
  const client = getClientMeta(req);

  const session = await AuthSession.create({
    userId: user._id,
    jti,
    refreshTokenHash: "pending",
    userAgent: client.userAgent,
    ip: client.ip,
    expiresAt,
  });

  const payload = {
    sub: String(user._id),
    sid: String(session._id),
    role: user.roles?.[0] || "Citizen",
  };

  const accessToken = signAccessToken({ ...payload, typ: "access" });
  const refreshToken = signRefreshToken({ ...payload, typ: "refresh", jti });
  session.refreshTokenHash = hashRefreshToken(refreshToken);
  await session.save();

  return { accessToken, refreshToken };
}

router.use(authLimiter);

router.post("/register", async (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !email || !password) {
    return res.status(400).json({ message: "name, email and password are required" });
  }
  if (String(password).length < 8) {
    return res.status(400).json({ message: "password must be at least 8 characters" });
  }

  const existing = await User.findOne({ email: String(email).toLowerCase() }).select("_id").lean();
  if (existing) {
    await writeAuditLog({ action: "register", status: "failure", email, req, metadata: { reason: "duplicate" } });
    return res.status(409).json({ message: "email already registered" });
  }

  const user = await User.create({
    name: String(name).trim(),
    email: String(email).toLowerCase(),
    passwordHash: await bcrypt.hash(String(password), env.bcryptRounds),
    roles: ["Citizen"],
  });

  await writeAuditLog({ action: "register", status: "success", userId: user._id, email: user.email, req });
  return res.status(201).json({ data: { user: toPublicUser(user) } });
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body || {};
  await seedDemoUsers();

  if (!email || !password) {
    return res.status(400).json({ message: "email and password are required" });
  }

  const user = await User.findOne({ email: String(email).toLowerCase() });
  if (!user) {
    await writeAuditLog({ action: "login", status: "failure", email, req, metadata: { reason: "not_found" } });
    return res.status(401).json({ message: "invalid credentials" });
  }

  const isLocked = user.security?.lockUntil && new Date(user.security.lockUntil).getTime() > Date.now();
  if (isLocked) {
    await writeAuditLog({
      action: "login",
      status: "failure",
      userId: user._id,
      email: user.email,
      req,
      metadata: { reason: "locked" },
    });
    return res.status(423).json({ message: "account is temporarily locked due to failed attempts" });
  }

  const passwordOk = await bcrypt.compare(String(password), user.passwordHash);
  if (!passwordOk) {
    const failedAttempts = (user.security?.failedAttempts || 0) + 1;
    const lockUntil =
      failedAttempts >= env.authMaxFailedAttempts
        ? new Date(Date.now() + env.authLockMinutes * 60 * 1000)
        : null;
    user.security = { failedAttempts, lockUntil };
    await user.save();
    await writeAuditLog({
      action: "login",
      status: "failure",
      userId: user._id,
      email: user.email,
      req,
      metadata: { reason: "password_mismatch", failedAttempts },
    });
    return res.status(401).json({ message: "invalid credentials" });
  }

  user.security = { failedAttempts: 0, lockUntil: null };
  await user.save();
  const { accessToken, refreshToken } = await createTokenPair(user, req);
  setRefreshCookie(res, refreshToken);
  await writeAuditLog({ action: "login", status: "success", userId: user._id, email: user.email, req });

  return res.json({
    data: {
      accessToken,
      user: toPublicUser(user),
    },
  });
});

router.post("/refresh", async (req, res) => {
  const refreshToken = req.cookies?.[env.refreshCookieName];
  if (!refreshToken) {
    return res.status(401).json({ message: "missing refresh token" });
  }

  try {
    const payload = verifyRefreshToken(refreshToken);
    const session = await AuthSession.findById(payload.sid);
    if (!session || session.revokedAt || new Date(session.expiresAt).getTime() < Date.now()) {
      return res.status(401).json({ message: "invalid refresh session" });
    }

    if (session.refreshTokenHash !== hashRefreshToken(refreshToken)) {
      session.revokedAt = new Date();
      session.revokedReason = "refresh_token_reuse_detected";
      await session.save();
      return res.status(401).json({ message: "refresh token reuse detected" });
    }

    const user = await User.findById(payload.sub);
    if (!user) {
      return res.status(401).json({ message: "user not found" });
    }

    const nextJti = generateJti();
    const accessToken = signAccessToken({
      sub: String(user._id),
      sid: String(session._id),
      role: user.roles?.[0] || "Citizen",
      typ: "access",
    });
    const nextRefreshToken = signRefreshToken({
      sub: String(user._id),
      sid: String(session._id),
      role: user.roles?.[0] || "Citizen",
      typ: "refresh",
      jti: nextJti,
    });

    session.jti = nextJti;
    session.refreshTokenHash = hashRefreshToken(nextRefreshToken);
    session.lastUsedAt = new Date();
    await session.save();

    setRefreshCookie(res, nextRefreshToken);
    await writeAuditLog({ action: "refresh", status: "success", userId: user._id, email: user.email, req });
    return res.json({ data: { accessToken } });
  } catch {
    return res.status(401).json({ message: "invalid refresh token" });
  }
});

router.post("/logout", async (req, res) => {
  const refreshToken = req.cookies?.[env.refreshCookieName];
  const authorization = req.headers.authorization || "";
  let sidFromAccess = "";

  if (authorization.startsWith("Bearer ")) {
    try {
      const payload = verifyAccessToken(authorization.slice("Bearer ".length));
      sidFromAccess = payload.sid;
    } catch {
      sidFromAccess = "";
    }
  }

  if (refreshToken) {
    try {
      const payload = verifyRefreshToken(refreshToken);
      await AuthSession.findOneAndUpdate(
        { _id: payload.sid, revokedAt: null },
        { revokedAt: new Date(), revokedReason: "logout" }
      );
    } catch {
      // ignore invalid cookie token on logout
    }
  } else if (sidFromAccess) {
    await AuthSession.findOneAndUpdate(
      { _id: sidFromAccess, revokedAt: null },
      { revokedAt: new Date(), revokedReason: "logout" }
    );
  }

  clearRefreshCookie(res);
  return res.status(204).send();
});

router.post("/google", async (req, res) => {
  const { idToken } = req.body || {};
  if (!idToken) {
    return res.status(400).json({ message: "idToken is required" });
  }

  try {
    const client = new OAuth2Client(env.googleClientId);
    const ticket = await client.verifyIdToken({ idToken, audience: env.googleClientId });
    const payload = ticket.getPayload();
    const email = (payload?.email || "").toLowerCase();
    if (!email) {
      return res.status(400).json({ message: "no email in id token" });
    }

    let user = await User.findOne({ email });
    if (!user) {
      user = await User.create({
        name: payload.name || "Google User",
        email,
        passwordHash: await bcrypt.hash(Math.random().toString(36).slice(2), env.bcryptRounds),
        roles: ["Citizen"],
        verification: { emailVerified: Boolean(payload.email_verified) },
      });
    }

    const { accessToken, refreshToken } = await createTokenPair(user, req);
    setRefreshCookie(res, refreshToken);
    await writeAuditLog({ action: "google_signin", status: "success", userId: user._id, email: user.email, req });

    return res.json({ data: { accessToken, user: toPublicUser(user) } });
  } catch (err) {
    await writeAuditLog({ action: "google_signin", status: "failure", email: "", req, metadata: { error: err.message } });
    return res.status(400).json({ message: "invalid id token" });
  }
});

router.get("/google/mobile/start", async (req, res) => {
  if (!canUseMobileGoogleOAuth()) {
    return res.status(500).json({ message: "mobile google oauth is not configured" });
  }

  const redirectUri = normalizeMobileRedirectUri(req.query.redirectUri);
  if (!isAllowedMobileRedirectUri(redirectUri)) {
    return res.status(400).json({ message: "invalid mobile redirect uri" });
  }

  const state = encodeMobileState({
    redirectUri,
    nonce: crypto.randomBytes(12).toString("hex"),
    createdAt: Date.now(),
  });

  const oauthClient = createMobileOAuthClient();
  const authUrl = oauthClient.generateAuthUrl({
    scope: ["openid", "profile", "email"],
    access_type: "offline",
    prompt: "consent",
    state,
  });
  return res.redirect(authUrl);
});

router.get("/google/mobile/callback", async (req, res) => {
  const parsedState = decodeMobileState(req.query.state);
  const redirectUri = normalizeMobileRedirectUri(parsedState?.redirectUri);
  if (!isAllowedMobileRedirectUri(redirectUri)) {
    return res.status(400).json({ message: "invalid mobile redirect uri in state" });
  }

  const oauthError = req.query.error;
  if (oauthError) {
    return res.redirect(`${redirectUri}?error=${encodeURIComponent(String(oauthError))}`);
  }

  if (!canUseMobileGoogleOAuth()) {
    return res.redirect(`${redirectUri}?error=oauth_not_configured`);
  }

  const code = req.query.code;
  if (!code) {
    return res.redirect(`${redirectUri}?error=missing_auth_code`);
  }

  try {
    const oauthClient = createMobileOAuthClient();
    const { tokens } = await oauthClient.getToken(String(code));
    const idToken = tokens.id_token;
    if (!idToken) {
      return res.redirect(`${redirectUri}?error=missing_id_token`);
    }

    const verifier = new OAuth2Client(env.googleClientId);
    const ticket = await verifier.verifyIdToken({ idToken, audience: env.googleClientId });
    const payload = ticket.getPayload();
    const email = (payload?.email || "").toLowerCase();
    if (!email) {
      return res.redirect(`${redirectUri}?error=missing_email`);
    }

    let user = await User.findOne({ email });
    if (!user) {
      user = await User.create({
        name: payload.name || "Google User",
        email,
        passwordHash: await bcrypt.hash(Math.random().toString(36).slice(2), env.bcryptRounds),
        roles: ["Citizen"],
        verification: { emailVerified: Boolean(payload.email_verified) },
      });
    }

    const mobileCode = generateJti();
    mobileOAuthCodeStore.set(mobileCode, {
      userId: String(user._id),
      expiresAt: Date.now() + 60 * 1000,
    });

    await writeAuditLog({ action: "google_mobile_callback", status: "success", userId: user._id, email: user.email, req });
    return res.redirect(`${redirectUri}?code=${encodeURIComponent(mobileCode)}`);
  } catch (err) {
    await writeAuditLog({
      action: "google_mobile_callback",
      status: "failure",
      email: "",
      req,
      metadata: { error: err.message },
    });
    return res.redirect(`${redirectUri}?error=google_oauth_failed`);
  }
});

router.post("/google/mobile/exchange", async (req, res) => {
  const { code } = req.body || {};
  if (!code) {
    return res.status(400).json({ message: "code is required" });
  }

  const sessionData = mobileOAuthCodeStore.get(String(code));
  mobileOAuthCodeStore.delete(String(code));
  if (!sessionData || sessionData.expiresAt < Date.now()) {
    return res.status(400).json({ message: "invalid or expired code" });
  }

  const user = await User.findById(sessionData.userId);
  if (!user) {
    return res.status(404).json({ message: "user not found" });
  }

  const { accessToken, refreshToken } = await createTokenPair(user, req);
  setRefreshCookie(res, refreshToken);
  await writeAuditLog({ action: "google_mobile_exchange", status: "success", userId: user._id, email: user.email, req });

  return res.json({ data: { accessToken, user: toPublicUser(user) } });
});

router.get("/me", async (req, res) => {
  const authorization = req.headers.authorization || "";
  if (!authorization.startsWith("Bearer ")) {
    return res.status(401).json({ message: "missing bearer token" });
  }
  try {
    const payload = verifyAccessToken(authorization.slice("Bearer ".length));
    const user = await User.findById(payload.sub);
    if (!user) {
      return res.status(401).json({ message: "user not found" });
    }
    return res.json({ data: { user: toPublicUser(user) } });
  } catch {
    return res.status(401).json({ message: "invalid token" });
  }
});

router.get("/sessions", async (req, res) => {
  const authorization = req.headers.authorization || "";
  if (!authorization.startsWith("Bearer ")) {
    return res.status(401).json({ message: "missing bearer token" });
  }
  try {
    const payload = verifyAccessToken(authorization.slice("Bearer ".length));
    const sessions = await AuthSession.find({
      userId: payload.sub,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    })
      .sort({ createdAt: -1 })
      .lean();

    return res.json({
      data: sessions.map((session) => ({
        id: String(session._id),
        ip: session.ip,
        userAgent: session.userAgent,
        createdAt: session.createdAt,
        lastUsedAt: session.lastUsedAt,
        expiresAt: session.expiresAt,
      })),
    });
  } catch {
    return res.status(401).json({ message: "invalid token" });
  }
});

router.delete("/sessions/:sessionId", async (req, res) => {
  const authorization = req.headers.authorization || "";
  if (!authorization.startsWith("Bearer ")) {
    return res.status(401).json({ message: "missing bearer token" });
  }
  try {
    const payload = verifyAccessToken(authorization.slice("Bearer ".length));
    await AuthSession.findOneAndUpdate(
      { _id: req.params.sessionId, userId: payload.sub, revokedAt: null },
      { revokedAt: new Date(), revokedReason: "manual_revoke" }
    );
    return res.status(204).send();
  } catch {
    return res.status(401).json({ message: "invalid token" });
  }
});

export default router;
