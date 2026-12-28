import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  Calculator,
  ClipboardCheck,
  Handshake,
  Layers,
  Search,
  Sparkles,
  UserRound,
} from 'lucide-react';
import DashboardNotice from '../../components/dashboard/DashboardNotice.jsx';
import DashboardPanel from '../../components/dashboard/DashboardPanel.jsx';
import PageHeader from '../../components/dashboard/PageHeader.jsx';
import StatCard from '../../components/dashboard/StatCard.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { DEMO_BENEFICIARY_ACTIVITY } from '../../data/dashboardDemo.js';
import usePartners from '../../hooks/usePartners.js';
import useSchemes from '../../hooks/useSchemes.js';
import usePageTitle from '../../hooks/usePageTitle.js';

const quickActions = [
  {
    title: 'Find Government Schemes',
    text: 'Browse stored schemes by category with full details.',
    to: '/beneficiary/schemes',
    icon: Search,
  },
  {
    title: 'Recommended Schemes',
    text: 'Try rule-based matching with stored scheme rules.',
    to: '/beneficiary/recommended',
    icon: Sparkles,
  },
  {
    title: 'Eligibility Checker',
    text: 'Preview stored eligibility rules and missing information.',
    to: '/beneficiary/eligibility',
    icon: ClipboardCheck,
  },
  {
    title: 'Get Scheme Assistance',
    text: 'View a scheme, stored partner details and approach guidance.',
    to: '/beneficiary/assistance',
    icon: Handshake,
  },
  {
    title: 'Loan Repayment Calculator',
    text: 'Try an illustrative EMI estimate with sample values.',
    to: '/beneficiary/repayment',
    icon: Calculator,
  },
];

function getCompletion(profile) {
  if (!profile) {
    return 0;
  }

  const values = [profile.full_name, profile.phone, profile.state, profile.district];
  const filled = values.filter((value) => String(value ?? '').trim() !== '').length;
  return Math.round((filled / values.length) * 100);
}

export default function BeneficiaryOverviewPage() {
  usePageTitle('Beneficiary Overview | StartupGrowth');

  const { user, profile, profileLoading } = useAuth();
  const {
    schemes,
    loading: schemesLoading,
    error: schemesError,
    reload: reloadSchemes,
  } = useSchemes();
  const {
    partners,
    loading: partnersLoading,
    error: partnersError,
    reload: reloadPartners,
  } = usePartners();
  const schemeCategories = Array.from(
    new Set(schemes.map((scheme) => scheme.category)),
  );
  const dataError = schemesError || partnersError;
  const hasProfile = Boolean(profile);
  const displayName =
    profile?.full_name?.trim() || user?.email || 'Beneficiary';
  const firstName = displayName.split(/\s+/)[0];
  const completion = getCompletion(profile);
  const location =
    [profile?.state, profile?.district].filter(Boolean).join(', ') ||
    'Not added yet';

  return (
    <>
      <PageHeader
        title="Beneficiary overview"
        description="Your beneficiary workspace: profile completion, scheme discovery, eligibility previews, channel partner guidance and recent activity."
        actions={
          <Link to="/beneficiary/recommended" className="dash-btn dash-btn--primary">
            Find my matches
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        }
      />

      <DashboardNotice>
        <strong>Beneficiary account.</strong> Your name and profile details come
        from your StartupGrowth account. Scheme records and partner counts come
        from the project database. Records marked sample are fictional preview
        data. Recent activity is sample data. StartupGrowth does not accept or
        process official government loan applications.
      </DashboardNotice>

      {dataError ? (
        <DashboardNotice variant="action" role="alert">
          Some database records could not be loaded. {dataError}{' '}
          <button
            type="button"
            className="bottom-link-btn"
            onClick={() => {
              if (schemesError) {
                reloadSchemes();
              }
              if (partnersError) {
                reloadPartners();
              }
            }}
          >
            Try again
          </button>
        </DashboardNotice>
      ) : null}

      <section className="bd-welcome" aria-labelledby="beneficiary-welcome-title">
        <div className="bd-welcome__content">
          <span className="bd-welcome__eyebrow">
            <BadgeCheck size={14} aria-hidden="true" />
            Beneficiary account
          </span>
          <h2 id="beneficiary-welcome-title">Welcome, {firstName}.</h2>
          <p>
            Your workspace brings scheme discovery, rule-based matching,
            eligibility previews, channel partner guidance and repayment
            planning into one place. Stored records marked sample are fictional
            preview data until verified records are loaded.
          </p>
          <div className="bd-welcome__actions">
            <Link to="/beneficiary/schemes" className="dash-btn dash-btn--teal">
              Explore schemes
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <Link to="/beneficiary/profile" className="dash-btn dash-btn--ghost">
              Open my profile
            </Link>
          </div>
        </div>

        <div className="bd-welcome__profile">
          <div className="bd-welcome__profile-head">
            <div
              className="bd-profile-ring"
              style={{ '--progress': `${completion}%` }}
              aria-label={`${completion}% profile completion`}
            >
              <span>{profileLoading && !hasProfile ? '…' : `${completion}%`}</span>
            </div>
            <div>
              <strong>{displayName}</strong>
              <span>Beneficiary account</span>
            </div>
          </div>

          <dl className="bd-profile-mini">
            <div>
              <dt>Email</dt>
              <dd>{user?.email ?? '—'}</dd>
            </div>
            <div>
              <dt>Location</dt>
              <dd>{location}</dd>
            </div>
            <div>
              <dt>Account</dt>
              <dd>Beneficiary</dd>
            </div>
          </dl>

          <Link to="/beneficiary/profile" className="bd-welcome__profile-link">
            Open my profile
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section className="dash-stats" aria-label="Beneficiary summary">
        <StatCard
          icon={UserRound}
          label="Profile completion"
          value={`${completion}%`}
          meta="From your account profile"
          tone="teal"
        />
        <StatCard
          icon={Sparkles}
          label="Active schemes"
          value={schemesLoading ? '…' : schemes.length}
          meta="Stored active scheme records"
          tone="navy"
        />
        <StatCard
          icon={Handshake}
          label="Channel partners"
          value={partnersLoading ? '…' : partners.length}
          meta="Stored active verified partners"
          tone="amber"
        />
        <StatCard
          icon={Layers}
          label="Scheme categories"
          value={schemesLoading ? '…' : schemeCategories.length}
          meta="Categories in stored schemes"
          tone="teal"
        />
      </section>

      <div className="dash-grid dash-grid--sidebar">
        <DashboardPanel
          title="Quick actions"
          description="Open a workspace section to preview the full layout."
          className="bd-overview-panel"
        >
          <div className="bd-quick-grid">
            {quickActions.map((action) => {
              const Icon = action.icon;

              return (
                <Link key={action.to} to={action.to} className="bd-quick-card">
                  <span className="bd-quick-card__icon" aria-hidden="true">
                    <Icon size={20} />
                  </span>
                  <h3>{action.title}</h3>
                  <p>{action.text}</p>
                  <span className="bd-quick-card__link">
                    Open section
                    <ArrowRight size={14} aria-hidden="true" />
                  </span>
                </Link>
              );
            })}
          </div>
        </DashboardPanel>

        <div className="dash-stack">
          <DashboardPanel
            title="Recent activity"
            description="Sample events for this workspace."
          >
            <ul className="bd-activity-list">
              {DEMO_BENEFICIARY_ACTIVITY.map((activity) => (
                <li key={activity.id}>
                  <span
                    className={`bd-activity-list__dot bd-activity-list__dot--${activity.tone}`}
                    aria-hidden="true"
                  />
                  <div>
                    <strong>{activity.title}</strong>
                    <span>{activity.detail}</span>
                    <span className="bd-activity-list__time">{activity.time}</span>
                  </div>
                </li>
              ))}
            </ul>
          </DashboardPanel>
        </div>
      </div>
    </>
  );
}
