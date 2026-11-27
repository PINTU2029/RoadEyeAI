import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../modules/auth/AuthContext";

export function ProtectedRoute({ children }) {
  const { isAuthenticated, isBootstrapping, logoutRedirect } = useAuth();
  const location = useLocation();

  // while auth is loading (e.g. refresh in progress) don't redirect
  if (isBootstrapping) return null;

  if (!isAuthenticated) {
    const target = logoutRedirect || "/login";
    return <Navigate replace state={{ from: location.pathname }} to={target} />;
  }

  return children;
}
