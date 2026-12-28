import { useNavigate } from 'react-router-dom';
import DashboardShell from './DashboardShell.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { ADMIN_NAV } from '../../data/dashboardNavigation.js';

function getInitials(name) {
  const parts = String(name ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 0) {
    return 'SG';
  }

  const first = parts[0][0] ?? '';
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return `${first}${last}`.toUpperCase() || 'SG';
}

export default function AdminDocumentsLayout() {
  const navigate = useNavigate();
  const { user, profile, signOut } = useAuth();
  const name = profile?.full_name?.trim() || user?.email || 'Administrator';
  const adminUser = {
    name,
    initials: getInitials(name),
    role: 'Administrator',
  };

  async function handleSignOut() {
    const { error } = await signOut();

    if (!error) {
      navigate('/login', { replace: true });
    }
  }

  return (
    <DashboardShell
      variant="admin"
      navItems={ADMIN_NAV}
      workspace="Admin workspace"
      workspaceHint="Official scheme documents for AI answers"
      user={adminUser}
      onSignOut={handleSignOut}
      badge="Admin · signed in"
      sidebarNote={
        <>
          <strong>Administrator access.</strong> Uploads use your Supabase
          session and the existing RLS rules. Add official government PDFs only.
        </>
      }
    />
  );
}
