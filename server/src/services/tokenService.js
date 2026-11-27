import crypto from "crypto";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

const minute = 60;
const hour = 60 * minute;
const day = 24 * hour;

function parseDurationToSeconds(value, fallbackSeconds) {
  if (!value) return fallbackSeconds;
  const match = /^(\d+)([smhd])$/i.exec(String(value).trim());
  if (!match) return fallbackSeconds;
  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();
  if (unit === "s") return amount;
  if (unit === "m") return amount * minute;
  if (unit === "h") return amount * hour;
  if (unit === "d") return amount * day;
  return fallbackSeconds;
}

export const accessTtlSeconds = parseDurationToSeconds(env.accessTokenTtl, 15 * minute);
export const refreshTtlSeconds = parseDurationToSeconds(env.refreshTokenTtl, 7 * day);

export function signAccessToken(payload) {
  return jwt.sign(payload, env.jwtAccessSecret, {
    expiresIn: accessTtlSeconds,
    issuer: "smart-traffic-server",
    audience: "smart-traffic-client",
  });
}

export function signRefreshToken(payload) {
  return jwt.sign(payload, env.jwtRefreshSecret, {
    expiresIn: refreshTtlSeconds,
    issuer: "smart-traffic-server",
    audience: "smart-traffic-client",
  });
}

export function verifyAccessToken(token) {
  return jwt.verify(token, env.jwtAccessSecret, {
    issuer: "smart-traffic-server",
    audience: "smart-traffic-client",
  });
}

export function verifyRefreshToken(token) {
  return jwt.verify(token, env.jwtRefreshSecret, {
    issuer: "smart-traffic-server",
    audience: "smart-traffic-client",
  });
}

export function generateJti() {
  return crypto.randomUUID();
}

export function hashRefreshToken(token) {
  return crypto.createHash("sha256").update(`${token}:${env.refreshTokenPepper}`).digest("hex");
}
