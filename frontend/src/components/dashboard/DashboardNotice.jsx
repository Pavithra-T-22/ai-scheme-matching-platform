import { Info } from 'lucide-react';

export default function DashboardNotice({
  children,
  variant = 'demo',
  role = 'note',
  className = '',
}) {
  return (
    <div
      className={`dash-notice dash-notice--${variant} ${className}`.trim()}
      role={role}
    >
      <Info size={17} aria-hidden="true" />
      <p>{children}</p>
    </div>
  );
}
