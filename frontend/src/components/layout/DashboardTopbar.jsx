import { Link } from 'react-router-dom';
import { ExternalLink, Menu, X } from 'lucide-react';

export default function DashboardTopbar({
  activeLabel,
  workspace,
  user,
  badge = 'Demo preview',
  menuOpen,
  menuButtonRef,
  menuId,
  onMenuToggle,
}) {
  return (
    <header className="dash-topbar">
      <div className="dash-topbar__left">
        <button
          ref={menuButtonRef}
          type="button"
          className="dash-topbar__menu"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          aria-controls={menuId}
          onClick={onMenuToggle}
        >
          {menuOpen ? (
            <X size={22} aria-hidden="true" />
          ) : (
            <Menu size={22} aria-hidden="true" />
          )}
        </button>

        <div className="dash-topbar__title-wrap">
          <span className="dash-topbar__crumb">{workspace}</span>
          <p className="dash-topbar__title">{activeLabel}</p>
        </div>
      </div>

      <div className="dash-topbar__right">
        <span className="dash-topbar__demo">{badge}</span>

        <Link
          to="/"
          className="dash-topbar__site"
          aria-label="Open public website"
        >
          <ExternalLink size={15} aria-hidden="true" />
          <span>Public site</span>
        </Link>

        <div className="dash-topbar__user">
          <span className="dash-avatar dash-avatar--sm">{user.initials}</span>
          <div>
            <strong>{user.name}</strong>
            <span>{user.role}</span>
          </div>
        </div>
      </div>
    </header>
  );
}
