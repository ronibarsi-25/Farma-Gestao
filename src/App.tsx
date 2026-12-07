import React, { useCallback, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import IntersectObserver from '@/components/common/IntersectObserver';
import { Toaster } from '@/components/ui/sonner';
import { AuthProvider } from '@/contexts/AuthContext';
import { RouteGuard } from '@/components/common/RouteGuard';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import LicenseScreen, {
  LICENSE_EXPIRES_STORAGE,
  LICENSE_KEY_STORAGE,
} from '@/components/license/LicenseScreen';
import { routes } from './routes';

function hasValidLicense(): boolean {
  try {
    const key = localStorage.getItem(LICENSE_KEY_STORAGE);
    const expires = localStorage.getItem(LICENSE_EXPIRES_STORAGE);
    if (!key || !expires) return false;
    const expiresAt = new Date(expires).getTime();
    if (Number.isNaN(expiresAt)) return false;
    return Date.now() < expiresAt;
  } catch {
    return false;
  }
}

const App: React.FC = () => {
  const [licensed, setLicensed] = useState<boolean>(hasValidLicense);
  const handleActivated = useCallback(() => setLicensed(true), []);

  return (
    <>
      <ErrorBoundary>
        {licensed ? (
          <Router>
            <AuthProvider>
              <RouteGuard>
                <IntersectObserver />
                <Routes>
                  {routes.map((route, index) => (
                    <Route key={index} path={route.path} element={route.element} />
                  ))}
                  <Route path="*" element={<Navigate to="/dashboard" replace />} />
                </Routes>
              </RouteGuard>
            </AuthProvider>
          </Router>
        ) : (
          <LicenseScreen onActivated={handleActivated} />
        )}
      </ErrorBoundary>
      <Toaster richColors position="top-right" />
    </>
  );
};

export default App;
