import { Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "./components/AppLayout";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { AlertsPage } from "./pages/AlertsPage";
import { DashboardPage } from "./pages/DashboardPage";
import { LoginPage } from "./pages/LoginPage";
import SignupPage from "./pages/SignupPage";
import { PrivacyPolicyPage } from "./pages/PrivacyPolicyPage";
import { ReportPage } from "./pages/ReportPage";
// import { SystemBlueprintPage } from "./pages/SystemBlueprintPage";
import { TrustPage } from "./pages/TrustPage";
import LandingPage from "./pages/LandingPage";
import { PredictionsPage } from "./pages/PredictionsPage";
import { CommunityPage } from "./pages/CommunityPage";
import { ProfilePage } from "./pages/ProfilePage";
import { LibraryPage } from "./pages/LibraryPage";
import Splash from "./pages/Splash";
import { useAppContext } from "./context/AppContext";
import { MaintenancePage } from "./pages/MaintenancePage";

function App() {
  const { hasSeenSplash } = useAppContext();
  const maintenanceEnabled = ["1", "true", "yes", "on"].includes(
    String(import.meta.env.VITE_MAINTENANCE_MODE || "").toLowerCase()
  );

  if (maintenanceEnabled) {
    return (
      <Routes>
        <Route path="/maintenance" element={<MaintenancePage />} />
        <Route path="*" element={<Navigate replace to="/maintenance" />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route path="/" element={!hasSeenSplash ? <Splash /> : <Navigate replace to="/landing" />} />
      <Route path="/landing" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route path="/privacy" element={<PrivacyPolicyPage />} />
      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/predictions" element={<PredictionsPage />} />
        <Route path="/report" element={<ReportPage />} />
        <Route path="/community" element={<CommunityPage />} />
        <Route path="/library" element={<LibraryPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/trust" element={<TrustPage />} />
        <Route path="/alerts" element={<AlertsPage />} />
        {/* <Route path="/blueprint" element={<SystemBlueprintPage />} /> */}
      </Route>
      <Route path="*" element={<Navigate replace to="/" />} />
    </Routes>
  );
}

export default App;
