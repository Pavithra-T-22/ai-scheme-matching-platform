import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';

export default function RequireAuth({ children }) {
  const { session, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="auth-loading" role="status">
        <span className="auth-loading__spinner" aria-hidden="true" />
        <p>Checking your session...</p>
      </div>
    );
  }

  // Only a valid Supabase session opens the beneficiary workspace.
  // Never use a role value from the browser to grant access.
  // Database RLS policies enforce which rows the user can read or change.
  if (!session) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children;
}
