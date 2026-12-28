import { Link, NavLink } from 'react-router-dom';
import { ArrowLeft, Info, LogOut, ShieldCheck, X } from 'lucide-react';
import Logo from '../brand/Logo.jsx';

export default function DashboardSidebar({
  id,
  navItems,
  workspace,
  workspaceHint,
  user,
  variant,
  onSignOut,
  note,
  isOpen,
  onClose,
  onNavigate,
}) {
  return (
    <aside
      id={id}
      className={`dash-sidebar${isOpen ? ' is-open' : ''}`}
      aria-label={`${workspace} navigation`}
    >
      <div className="dash-sidebar__brand">
        <Link to="/" aria-label="StartupGrowth home" onClick={onNavigate}>
          <Logo variant="light" />
        </Link>
        <button
          type="button"
          className="dash-sidebar__close"
          aria-label="Close navigation menu"
          onClick={onClose}
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>

      <div className="dash-workspace">
        <span className="dash-workspace__icon" aria-hidden="true">
          <ShieldCheck size={19} />
        </span>
        <div>
          <strong>{workspace}</strong>
          <span>{workspaceHint}</span>
        </div>
      </div>

      <nav className="dash-sidebar__nav" aria-label="Dashboard sections">
        <p className="dash-sidebar__label">Workspace</p>
        {navItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `dash-nav-link${isActive ? ' is-active' : ''}`
              }
              onClick={onNavigate}
            >
              <Icon size={18} aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="dash-sidebar__footer">
        <div className="dash-sidebar__user">
          <span className="dash-avatar dash-avatar--sm">{user.initials}</span>
          <div>
            <strong>{user.name}</strong>
            <span>{user.role}</span>
          </div>
        </div>

        <div className="dash-sidebar__note">
          <Info size={15} aria-hidden="true" />
          {note ?? (
            variant === 'beneficiary' ? (
              <p>
                <strong>Beneficiary account.</strong> Your account details are
                stored in your profile. Scheme records are sample data until
                verified.
              </p>
            ) : (
              <p>
                <strong>Demo preview.</strong> All records are fictional sample
                data. No account is signed in, admin access is not active, and
                changes are not saved.
              </p>
            )
          )}
        </div>

        {onSignOut ? (
          <button
            type="button"
            className="dash-sidebar__logout"
            onClick={onSignOut}
          >
            <LogOut size={15} aria-hidden="true" />
            Log out
          </button>
        ) : null}

        <Link to="/" className="dash-sidebar__site-link" onClick={onNavigate}>
          <ArrowLeft size={15} aria-hidden="true" />
          Back to public website
        </Link>
      </div>
    </aside>
  );
}
