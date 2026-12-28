import { useEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import DashboardSidebar from './DashboardSidebar.jsx';
import DashboardTopbar from './DashboardTopbar.jsx';

const SIDEBAR_ID = 'dashboard-sidebar';

export default function DashboardShell({
  variant,
  navItems,
  workspace,
  workspaceHint,
  user,
  onSignOut,
  badge,
  sidebarNote,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const menuButtonRef = useRef(null);
  const location = useLocation();

  const activeItem =
    navItems.find((item) =>
      item.end
        ? location.pathname === item.to
        : location.pathname.startsWith(item.to),
    ) ?? navItems[0];

  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setIsOpen(false);
        menuButtonRef.current?.focus();
      }
    }

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  function closeMenu({ restoreFocus = false } = {}) {
    setIsOpen(false);
    if (restoreFocus) {
      menuButtonRef.current?.focus();
    }
  }

  return (
    <div className={`dash-shell dash-shell--${variant}`}>
      <div className="dash-shell__body">
        <DashboardSidebar
          id={SIDEBAR_ID}
          navItems={navItems}
          workspace={workspace}
          workspaceHint={workspaceHint}
          user={user}
          variant={variant}
          onSignOut={onSignOut}
          note={sidebarNote}
          isOpen={isOpen}
          onClose={() => closeMenu({ restoreFocus: true })}
          onNavigate={() => setIsOpen(false)}
        />

        {isOpen ? (
          <button
            type="button"
            className="dash-sidebar-overlay"
            aria-label="Close navigation menu"
            onClick={() => closeMenu()}
          />
        ) : null}

        <div className="dash-main">
          <DashboardTopbar
            activeLabel={activeItem.label}
            workspace={workspace}
            user={user}
            badge={
              badge ??
              (variant === 'beneficiary' ? 'Beneficiary' : 'Demo preview')
            }
            menuOpen={isOpen}
            menuButtonRef={menuButtonRef}
            menuId={SIDEBAR_ID}
            onMenuToggle={() => setIsOpen((current) => !current)}
          />

          <main id="main-content" tabIndex={-1} className="dash-content">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
