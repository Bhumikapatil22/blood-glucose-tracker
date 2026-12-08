import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/** Only logged-in users can see the nested routes. */
export function ProtectedRoute() {
  const { user, loading } = useAuth();
  if (loading) return <p className="center-message">Loading…</p>;
  return user ? <Outlet /> : <Navigate to="/login" replace />;
}

/** Login / register pages: logged-in users are sent to the dashboard instead. */
export function GuestRoute() {
  const { user, loading } = useAuth();
  if (loading) return <p className="center-message">Loading…</p>;
  return user ? <Navigate to="/" replace /> : <Outlet />;
}
