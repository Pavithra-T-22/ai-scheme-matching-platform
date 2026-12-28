import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import DashboardNotice from '../../components/dashboard/DashboardNotice.jsx';
import DashboardPanel from '../../components/dashboard/DashboardPanel.jsx';
import PageHeader from '../../components/dashboard/PageHeader.jsx';
import StatusBadge from '../../components/dashboard/StatusBadge.jsx';
import {
  DEMO_APPLICATIONS,
  DEMO_APPLICATION_STATUSES,
} from '../../data/dashboardDemo.js';
import usePageTitle from '../../hooks/usePageTitle.js';
import { formatInr } from '../../utils/format.js';

const FILTERS = ['All', ...DEMO_APPLICATION_STATUSES];

export default function AdminApplicationsPage() {
  usePageTitle('Beneficiary Applications | StartupGrowth');

  const [statusFilter, setStatusFilter] = useState('All');
  const [query, setQuery] = useState('');

  const normalizedQuery = query.trim().toLowerCase();
  const filteredApplications = DEMO_APPLICATIONS.filter((application) => {
    const matchesStatus =
      statusFilter === 'All' || application.status === statusFilter;
    const matchesQuery =
      !normalizedQuery ||
      [
        application.id,
        application.applicant,
        application.schemeName,
        application.location,
        application.category,
      ]
        .join(' ')
        .toLowerCase()
        .includes(normalizedQuery);

    return matchesStatus && matchesQuery;
  });

  function countFor(status) {
    return status === 'All'
      ? DEMO_APPLICATIONS.length
      : DEMO_APPLICATIONS.filter((item) => item.status === status).length;
  }

  function resetFilters() {
    setStatusFilter('All');
    setQuery('');
  }

  return (
    <>
      <PageHeader
        title="Beneficiary Applications"
        description="Preview sample application records in the admin workspace. Open a record to view its details and sample status controls."
      />

      <DashboardNotice>
        <strong>Demo application records only.</strong> These records are
        sample data for UI preview. No real beneficiary submitted them, and
        status changes are not saved. StartupGrowth does not accept or process
        official government loan applications.
      </DashboardNotice>

      <div className="dash-toolbar">
        <label className="dash-search">
          <span className="dash-sr-only">Search demo applications</span>
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            className="dash-input"
            placeholder="Search by applicant, ID or scheme"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>

        <div className="dash-chips" role="group" aria-label="Filter by application status">
          {FILTERS.map((item) => (
            <button
              key={item}
              type="button"
              className={`dash-chip${statusFilter === item ? ' is-active' : ''}`}
              aria-pressed={statusFilter === item}
              onClick={() => setStatusFilter(item)}
            >
              {item}
              <span className="dash-chip__count">{countFor(item)}</span>
            </button>
          ))}
        </div>
      </div>

      {filteredApplications.length > 0 ? (
        <DashboardPanel
          title="Application records"
          description={`Showing ${filteredApplications.length} of ${DEMO_APPLICATIONS.length} demo records.`}
          action={<span className="dash-soft-tag">Demo records</span>}
          bodyClassName="dash-panel__body--flush"
        >
          <div
            className="dash-table-wrap"
            role="region"
            aria-label="Demo beneficiary applications"
            tabIndex={0}
          >
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Application</th>
                  <th>Applicant</th>
                  <th>Scheme</th>
                  <th>Submitted</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredApplications.map((application) => (
                  <tr key={application.id}>
                    <td>
                      <span className="dash-table__primary dash-table__mono">
                        {application.id}
                      </span>
                      <span className="dash-table__sub dash-table__amount">
                        {formatInr(application.amount)} sample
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
                    <td>
                      <span className="dash-table__primary">
                        {application.schemeName}
                      </span>
                      <span className="dash-table__sub">
                        {application.category}
                      </span>
                    </td>
                    <td>{application.submittedOn}</td>
                    <td>
                      <StatusBadge status={application.status} />
                    </td>
                    <td>
                      <Link
                        to={`/admin/applications/${application.id}`}
                        className="dash-btn dash-btn--outline dash-btn--sm"
                        aria-label={`View details for demo application ${application.id}`}
                      >
                        View details
                        <ArrowRight size={14} aria-hidden="true" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </DashboardPanel>
      ) : (
        <div className="dash-empty">
          <span className="dash-empty__icon" aria-hidden="true">
            <Search size={24} />
          </span>
          <h2>No demo applications match this filter.</h2>
          <p>Try another status or clear the search text.</p>
          <button
            type="button"
            className="dash-btn dash-btn--outline"
            onClick={resetFilters}
          >
            Clear filters
          </button>
        </div>
      )}
    </>
  );
}
