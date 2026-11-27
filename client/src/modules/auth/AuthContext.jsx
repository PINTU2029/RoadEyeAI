import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { authApi } from "../../services/apiClient";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [accessToken, setAccessToken] = useState("");
  const [profile, setProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [logoutRedirect, setLogoutRedirect] = useState("");

  async function login(payload) {
    setIsLoading(true);
    try {
      const response = await authApi.login(payload);
      setAccessToken(response.data.accessToken);
      setProfile(response.data.user);
      return response;
    } finally {
      setIsLoading(false);
    }
  }

  async function register(payload) {
    setIsLoading(true);
    try {
      const response = await authApi.register(payload);
      // after successful registration, perform login to obtain tokens
      await login({ email: payload.email, password: payload.password });
      return response;
    } finally {
      setIsLoading(false);
    }
  }

  async function googleLogin(idToken) {
    setIsLoading(true);
    try {
      const response = await authApi.googleSignIn({ idToken });
      setAccessToken(response.data.accessToken);
      setProfile(response.data.user);
      return response;
    } finally {
      setIsLoading(false);
    }
  }

  async function mobileGoogleExchange(code) {
    setIsLoading(true);
    try {
      const response = await authApi.mobileGoogleExchange({ code });
      setAccessToken(response.data.accessToken);
      setProfile(response.data.user);
      return response;
    } finally {
      setIsLoading(false);
    }
  }

  async function refresh() {
    setIsLoading(true);
    try {
      const r = await authApi.refresh();
      if (r?.data?.accessToken) {
        setAccessToken(r.data.accessToken);
        // fetch profile
        try {
          const me = await authApi.me(r.data.accessToken);
          setProfile(me.data.user);
        } catch (e) {
          // ignore
        }
      }
      return r;
    } catch (e) {
      // no-op if refresh fails
      return null;
    } finally {
      setIsLoading(false);
    }
  }

  function logout(options = {}) {
    const redirectTo = options?.redirectTo || "";
    try {
      authApi.logout().catch(() => {});
    } finally {
      setAccessToken("");
      setProfile(null);
      setLogoutRedirect(redirectTo);
    }
  }

  function clearLogoutRedirect() {
    setLogoutRedirect("");
  }

  useEffect(() => {
    // attempt silent refresh on mount (server uses httpOnly refresh cookie)
    let mounted = true;
    (async () => {
      try {
        if (!mounted) return;
        setIsBootstrapping(true);
        await refresh();
      } catch {
        // ignore
      } finally {
        if (mounted) setIsBootstrapping(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const value = useMemo(
    () => ({
      accessToken,
      profile,
      isLoading,
      isBootstrapping,
      isAuthenticated: Boolean(accessToken),
      logoutRedirect,
      login,
      register,
      googleLogin,
      mobileGoogleExchange,
      logout,
      clearLogoutRedirect,
    }),
    [accessToken, profile, isLoading, isBootstrapping, logoutRedirect]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
