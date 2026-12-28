import { Link, Navigate, useLocation } from 'react-router-dom';
import { Home, RefreshCw, ShieldAlert, UserRound } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';

function AdminGate({ icon: Icon, title, children, actions }) {
  return (
    <div className="admin-gate">
      <div className="admin-gate__card">
        <span className="admin-gate__icon" aria-hidden="true">
          <Icon size={26} />
        </span>
        <h1>{title}</h1>
        <div className="admin-gate__copy">{children}</div>
        <div className="admin-gate__actions">{actions}</div>
      </div>
    </div>
  );
}

export default function RequireAdmin({ children }) {
  const {
    session,
    profile,
    loading,
    profileLoading,
    profileError,
    refreshProfile,
  } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="auth-loading" role="status">
        <span className="auth-loading__spinner" aria-hidden="true" />
        <p>Checking your session...</p>
      </div>
    );
  }

  if (!session) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (profileLoading || (!profile && !profileError)) {
    return (
      <div className="auth-loading" role="status">
        <span className="auth-loading__spinner" aria-hidden="true" />
        <p>Checking administrator access...</p>
      </div>
    );
  }

  if (profileError) {
    return (
      <AdminGate
        icon={ShieldAlert}
        title="Could not check administrator access"
        actions={
          <>
            <button
              type="button"
              className="dash-btn dash-btn--primary"
              onClick={refreshProfile}
            >
              <RefreshCw size={16} aria-hidden="true" />
              Try again
            </button>
            <Link to="/" className="dash-btn dash-btn--outline">
              <Home size={16} aria-hidden="true" />
              Back to home
            </Link>
          </>
        }
      >
        <p>{profileError}</p>
        <p>
          The page needs your own profile row to check the administrator role.
          Your Supabase RLS rules are not changed.
        </p>
      </AdminGate>
    );
  }

  // This guard only controls what the browser shows. The Flask backend checks
  // the same Supabase token and the profiles row role for every upload and
  // document-list request. Do not treat this client check as the security
  // boundary.
  const profileMatchesSession =
    profile && profile.id === session.user?.id;
  const isAdmin = profileMatchesSession && profile.role === 'admin';

  if (!isAdmin) {
    return (
      <AdminGate
        icon={ShieldAlert}
        title="Administrator access required"
        actions={
          <>
            <Link to="/beneficiary" className="dash-btn dash-btn--primary">
              <UserRound size={16} aria-hidden="true" />
              Open beneficiary workspace
            </Link>
            <Link to="/" className="dash-btn dash-btn--outline">
              <Home size={16} aria-hidden="true" />
              Back to home
            </Link>
          </>
        }
      >
        <p>
          This page is for StartupGrowth administrators. Your signed-in account
          does not have the administrator role.
        </p>
        <p>
          Public sign-up creates beneficiary accounts only. The backend rejects
          upload and list requests from non-administrator sessions.
        </p>
      </AdminGate>
    );
  }

  return children;
}
