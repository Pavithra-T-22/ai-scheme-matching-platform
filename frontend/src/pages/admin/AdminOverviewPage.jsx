import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  Clock3,
  FileText,
  UsersRound,
} from 'lucide-react';
import DashboardNotice from '../../components/dashboard/DashboardNotice.jsx';
import DashboardPanel from '../../components/dashboard/DashboardPanel.jsx';
import PageHeader from '../../components/dashboard/PageHeader.jsx';
import StatCard from '../../components/dashboard/StatCard.jsx';
import StatusBadge from '../../components/dashboard/StatusBadge.jsx';
import {
  DEMO_ADMIN_STATS,
  DEMO_APPLICATIONS,
  DEMO_MONTHLY_APPLICATIONS,
  DEMO_STATUS_BREAKDOWN,
} from '../../data/dashboardDemo.js';
import usePageTitle from '../../hooks/usePageTitle.js';

const STATUS_TONES = {
  Submitted: 'submitted',
  'Under review': 'review',
  'Documents requested': 'docs',
  Approved: 'approved',
  Rejected: 'rejected',
};

const recentApplications = [...DEMO_APPLICATIONS]
  .sort((a, b) => new Date(b.submittedOn) - new Date(a.submittedOn))
  .slice(0, 5);

const maxMonthlyCount = Math.max(
  ...DEMO_MONTHLY_APPLICATIONS.map((item) => item.count),
);

export default function AdminOverviewPage() {
  usePageTitle('Admin Overview | StartupGrowth');

  const stats = DEMO_ADMIN_STATS;
  const totalApplications = stats.applications;

  return (
    <>
      <PageHeader
        title="Admin overview"
        description="A sample view of beneficiary numbers, application volume and review workload."
        actions={
          <Link to="/admin/applications" className="dash-btn dash-btn--primary">
            Review applications
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        }
      />

      <DashboardNotice>
        <strong>Demo admin data only.</strong> All statistics, charts and
        records on this page are sample data for UI preview. No live accounts
        or real applications exist. StartupGrowth does not accept or process
        official government loan applications.
      </DashboardNotice>

      <section className="dash-stats" aria-label="Sample admin statistics">
        <StatCard
          icon={UsersRound}
          label="Registered beneficiaries"
          value={stats.beneficiaries.toLocaleString('en-IN')}
          meta="Sample total"
          tone="teal"
        />
        <StatCard
          icon={FileText}
          label="Total applications"
          value={stats.applications}
          meta="Sample total"
          tone="navy"
        />
        <StatCard
          icon={Clock3}
          label="Under review"
          value={stats.underReview}
          meta="Sample open workload"
          tone="amber"
        />
        <StatCard
          icon={BadgeCheck}
          label="Approved applications"
          value={stats.approved}
          meta="Sample decisions"
          tone="teal"
        />
      </section>

      <div className="dash-grid dash-grid--sidebar">
        <DashboardPanel
          title="Applications over time"
          description="Sample application volume for the last six months."
          action={<span className="dash-soft-tag">Demo chart</span>}
        >
          <div
            className="ad-chart"
            role="img"
            aria-label="Sample applications by month: July 48, August 55, September 62, October 68, November 71, December 82."
          >
            {DEMO_MONTHLY_APPLICATIONS.map((item) => (
              <div key={item.month} className="ad-chart__col">
                <div className="ad-chart__bar-wrap">
                  <div
                    className="ad-chart__bar"
                    style={{
                      height: `${Math.round((item.count / maxMonthlyCount) * 100)}%`,
                    }}
                  >
                    <span className="ad-chart__value">{item.count}</span>
                  </div>
                </div>
                <span className="ad-chart__label">{item.month}</span>
              </div>
            ))}
          </div>
          <p className="ad-chart__foot">
            Sample total: <strong>{stats.applications}</strong> demo
            applications in the last six months.
          </p>
        </DashboardPanel>

        <DashboardPanel
          title="Status breakdown"
          description={`All ${totalApplications} sample applications by current status.`}
        >
          <div className="ad-status-list">
            {DEMO_STATUS_BREAKDOWN.map((item) => {
              const percent = Math.round((item.count / totalApplications) * 100);
              const tone = STATUS_TONES[item.status] ?? 'submitted';

              return (
                <div
                  key={item.status}
                  className={`ad-status-row ad-status-row--${tone}`}
                >
                  <div className="ad-status-row__top">
                    <span>{item.status}</span>
                    <strong>
                      {item.count} <span>({percent}%)</span>
                    </strong>
                  </div>
                  <div className="ad-status-row__track" aria-hidden="true">
                    <span style={{ width: `${percent}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </DashboardPanel>
      </div>

      <DashboardPanel
        title="Recent demo applications"
        description="The latest sample application records in the admin workspace."
        action={
          <Link to="/admin/applications" className="dash-panel__link">
            View all applications
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        }
        bodyClassName="dash-panel__body--flush"
      >
        <div
          className="dash-table-wrap"
          role="region"
          aria-label="Recent sample applications"
          tabIndex={0}
        >
          <table className="dash-table">
            <thead>
              <tr>
                <th>Application</th>
                <th>Applicant</th>
                <th>Scheme</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {recentApplications.map((application) => (
                <tr key={application.id}>
                  <td>
                    <span className="dash-table__primary dash-table__mono">
                      {application.id}
                    </span>
                    <span className="dash-table__sub">
                      {application.category}
                    </span>
                  </td>
                  <td>
                    <span className="dash-table__primary">
                      {application.applicant}
                    </span>
                    <span className="dash-table__sub">
                      {application.location}
                    </span>
                  </td>
                  <td>{application.schemeName}</td>
                  <td>
                    <StatusBadge status={application.status} />
                  </td>
                  <td>
                    <Link
                      to={`/admin/applications/${application.id}`}
                      className="dash-btn dash-btn--outline dash-btn--sm"
                      aria-label={`View demo application ${application.id}`}
                    >
                      View
                      <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DashboardPanel>
    </>
  );
}
