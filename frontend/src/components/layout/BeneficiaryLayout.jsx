import { useNavigate } from 'react-router-dom';
import AIChatWidget from '../ai/AIChatWidget.jsx';
import DashboardShell from './DashboardShell.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { BENEFICIARY_NAV } from '../../data/dashboardNavigation.js';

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

export default function BeneficiaryLayout() {
  const navigate = useNavigate();
  const { user, profile, signOut } = useAuth();
  const name = profile?.full_name?.trim() || user?.email || 'Beneficiary';
  const beneficiaryUser = {
    name,
    initials: getInitials(name),
    role: 'Beneficiary',
  };

  async function handleSignOut() {
    const { error } = await signOut();

    if (!error) {
      navigate('/login', { replace: true });
    }
  }

  return (
    <>
      <DashboardShell
        variant="beneficiary"
        navItems={BENEFICIARY_NAV}
        workspace="Beneficiary workspace"
        workspaceHint="Scheme discovery, matching and assistance"
        user={beneficiaryUser}
        onSignOut={handleSignOut}
      />
      <AIChatWidget />
    </>
  );
}
