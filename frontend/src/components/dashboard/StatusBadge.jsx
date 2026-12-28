const TONES = {
  approved: 'success',
  active: 'success',
  published: 'success',
  verified: 'success',
  'under review': 'info',
  submitted: 'info',
  received: 'info',
  'documents requested': 'warning',
  pending: 'warning',
  draft: 'warning',
  'pending review': 'warning',
  'potential match': 'success',
  'partial match': 'warning',
  'not a match': 'neutral',
  'more information needed': 'info',
  rejected: 'danger',
  stopped: 'danger',
  inactive: 'neutral',
};

export default function StatusBadge({ status }) {
  const tone = TONES[String(status).toLowerCase()] ?? 'neutral';

  return (
    <span className={`dash-badge dash-badge--${tone}`}>
      {status}
    </span>
  );
}
