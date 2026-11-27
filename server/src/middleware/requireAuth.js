import { User } from "../models/User.js";
import { verifyAccessToken } from "../services/tokenService.js";

export async function requireAuth(req, res, next) {
  const authorization = req.headers.authorization || "";
  if (!authorization.startsWith("Bearer ")) {
    return res.status(401).json({ message: "missing bearer token" });
  }

  try {
    const accessToken = authorization.slice("Bearer ".length);
    const payload = verifyAccessToken(accessToken);
    const user = await User.findById(payload.sub).lean();
    if (!user) {
      return res.status(401).json({ message: "invalid or expired token" });
    }

    req.user = {
      id: String(user._id),
      name: user.name,
      email: user.email,
      role: user.roles?.[0] || "Citizen",
      roles: user.roles || ["Citizen"],
      sessionId: payload.sid,
    };
    return next();
  } catch {
    return res.status(401).json({ message: "invalid or expired token" });
  }
}
