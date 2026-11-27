import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login.jsx';
import Signup from './pages/Signup.jsx';
import Dashboard from './pages/Dashboard.jsx';
import AdminPanel from './pages/AdminPanel.jsx';
import { TrafficProvider } from './TrafficContext';
import { I18nProvider } from './I18nContext';

function RequireAdminAuth({ children }) {
  const token = typeof window !== 'undefined' ? localStorage.getItem('adminToken') : '';
  return token ? children : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <I18nProvider>
      <TrafficProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Navigate to="/login" replace />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/dashboard" element={<RequireAdminAuth><Dashboard /></RequireAdminAuth>} />
            <Route path="/admin" element={<RequireAdminAuth><AdminPanel /></RequireAdminAuth>} />
          </Routes>
        </BrowserRouter>
      </TrafficProvider>
    </I18nProvider>
  );
}
