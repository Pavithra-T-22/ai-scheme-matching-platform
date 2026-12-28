import DashboardShell from './DashboardShell.jsx';
import { ADMIN_NAV, ADMIN_DEMO_USER } from '../../data/dashboardNavigation.js';

export default function AdminLayout() {
  return (
    <DashboardShell
      variant="admin"
      navItems={ADMIN_NAV}
      workspace="Admin workspace"
      workspaceHint="Schemes, rules, documents and applications"
      user={ADMIN_DEMO_USER}
    />
  );
}
