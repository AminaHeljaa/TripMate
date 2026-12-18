import { useCallback, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { tripMateApi } from './api/tripMateApi';
import { ToastStack } from './components/Toast';
import { ThemeProvider } from './context/ThemeContext';
import { LoginPage } from './pages/LoginPage';
import { MyTripsPage } from './pages/MyTripsPage';
import { ProfilePage } from './pages/ProfilePage';
import { RegisterPage } from './pages/RegisterPage';
import { TripWorkspacePage } from './pages/TripWorkspacePage';
import type { ToastMessage, User } from './types/models';

function AppRoutes() {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(() => tripMateApi.getSessionUser());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((type: ToastMessage['type'], text: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const handleDismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const handleAuthSuccess = (loggedUser: User) => {
    setUser(loggedUser);
    notify('success', `Dobrodošli u TripMate, ${loggedUser.first_name}!`);
    navigate('/');
  };

  const handleLogout = () => {
    tripMateApi.logout();
    setUser(null);
    notify('info', 'Odjavili ste se sa TripMate naloga.');
    navigate('/login');
  };

  return (
    <>
      <Routes>
        <Route
          path="/login"
          element={
            user ? <Navigate to="/" replace /> : <LoginPage onSuccess={handleAuthSuccess} />
          }
        />
        <Route
          path="/register"
          element={
            user ? <Navigate to="/" replace /> : <RegisterPage onSuccess={handleAuthSuccess} />
          }
        />
        <Route
          path="/"
          element={
            user ? (
              <MyTripsPage user={user} onLogout={handleLogout} onNotify={notify} />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        <Route
          path="/trips/:tripId"
          element={
            user ? (
              <TripWorkspacePage user={user} onLogout={handleLogout} onNotify={notify} />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        <Route
          path="/profil"
          element={
            user ? (
              <ProfilePage
                user={user}
                onUpdateUser={setUser}
                onLogout={handleLogout}
                onNotify={notify}
              />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        <Route path="*" element={<Navigate to={user ? '/' : '/login'} replace />} />
      </Routes>

      <ToastStack toasts={toasts} onDismiss={handleDismissToast} />
    </>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <MotionConfig reducedMotion="user">
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </MotionConfig>
    </ThemeProvider>
  );
}
