export function requireRoles(...allowedRoles) {
  const roleSet = new Set(
    allowedRoles
      .map((role) => String(role || "").trim().toLowerCase())
      .filter(Boolean)
  );

  return (req, res, next) => {
    const roles = (req.user?.roles || [])
      .map((role) => String(role || "").trim().toLowerCase())
      .filter(Boolean);
    const isAllowed = roles.some((role) => roleSet.has(role));
    if (!isAllowed) {
      return res.status(403).json({ message: "forbidden: insufficient role" });
    }
    return next();
  };
}
