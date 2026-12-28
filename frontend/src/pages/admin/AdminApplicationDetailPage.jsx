import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, FileText, Info, Save } from 'lucide-react';
import CategoryIcon from '../../components/dashboard/CategoryIcon.jsx';
import DashboardNotice from '../../components/dashboard/DashboardNotice.jsx';
import DashboardPanel from '../../components/dashboard/DashboardPanel.jsx';
import PageHeader from '../../components/dashboard/PageHeader.jsx';
import StatusBadge from '../../components/dashboard/StatusBadge.jsx';
import {
  DEMO_APPLICATION_STATUSES,
  getDemoApplication,
  getDemoDocuments,
} from '../../data/dashboardDemo.js';
import usePageTitle from '../../hooks/usePageTitle.js';
import { formatInr } from '../../utils/format.js';

export default function AdminApplicationDetailPage() {
  const { applicationId } = useParams();
  const application = getDemoApplication(applicationId);

  usePageTitle(
    application
      ? `${application.id} | Admin Applications | StartupGrowth`
      : 'Application not found | StartupGrowth',
  );

  const [nextStatus, setNextStatus] = useState(application?.status ?? '');
  const [adminNote, setAdminNote] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    setNextStatus(application?.status ?? '');
    setAdminNote('');
    setNotice('');
  }, [applicationId, application?.status]);

  if (!application) {
    return (
      <>
        <PageHeader
          title="Application not found"
          description="This demo application ID does not exist in the sample data."
          backLink={{ to: '/admin/applications', label: 'Back to applications' }}
        />
        <DashboardNotice>
          Choose a sample record from the applications list to view its
          details.
        </DashboardNotice>
        <Link to="/admin/applications" className="dash-btn dash-btn--primary">
          <ArrowLeft size={16} aria-hidden="true" />
          Back to demo applications
        </Link>
      </>
    );
  }

  const documents = getDemoDocuments(application);

  function handleStatusSubmit(event) {
    event.preventDefault();

    if (nextStatus === application.status) {
      setNotice(
        'Demo preview: choose a different status to preview a status update. No change is saved.',
      );
      return;
    }

    setNotice(
      `Demo preview: the status change to "${nextStatus}" is not connected, and no change is saved.`,
    );
  }

  return (
    <>
      <PageHeader
        title={`Application ${application.id}`}
        description={`Demo application from ${application.applicant} for ${application.schemeName}.`}
        backLink={{ to: '/admin/applications', label: 'Back to applications' }}
        actions={<StatusBadge status={application.status} />}
      />

      <DashboardNotice>
        <strong>Demo application record only.</strong> All applicant details,
        documents and status updates on this page are sample data for UI
        preview. StartupGrowth does not accept or process official government
        loan applications.
      </DashboardNotice>

      {notice ? (
        <DashboardNotice variant="action" role="status">
          {notice}
        </DashboardNotice>
      ) : null}

      <div className="dash-grid dash-grid--sidebar">
        <div className="dash-stack">
          <DashboardPanel title="Applicant details">
            <div className="ad-applicant-head">
              <span className="dash-avatar dash-avatar--lg">
                {application.initials}
              </span>
              <div>
                <h3>{application.applicant}</h3>
                <p>
                  Demo applicant · {application.beneficiaryId} ·{' '}
                  {application.location}
                </p>
              </div>
            </div>

            <dl className="ad-detail-grid">
              <div>
                <dt>Email</dt>
                <dd>{application.email}</dd>
              </div>
              <div>
                <dt>Phone (sample)</dt>
                <dd>{application.phone}</dd>
              </div>
              <div>
                <dt>Enterprise</dt>
                <dd>{application.business}</dd>
              </div>
              <div>
                <dt>Beneficiary ID</dt>
                <dd>{application.beneficiaryId}</dd>
              </div>
            </dl>
          </DashboardPanel>

          <DashboardPanel title="Application details">
            <dl className="ad-detail-grid">
              <div>
                <dt>Scheme (demo)</dt>
                <dd className="ad-detail-grid__entity">
                  <CategoryIcon category={application.category} size={17} />
                  <span>{application.schemeName}</span>
                </dd>
              </div>
              <div>
                <dt>Category</dt>
                <dd>{application.category}</dd>
              </div>
              <div>
                <dt>Sample amount</dt>
                <dd>{formatInr(application.amount)}</dd>
              </div>
              <div>
                <dt>Submitted on</dt>
                <dd>{application.submittedOn}</dd>
              </div>
              <div>
                <dt>Last updated</dt>
                <dd>{application.updatedOn}</dd>
              </div>
              <div>
                <dt>Demo reviewer</dt>
                <dd>{application.reviewer}</dd>
              </div>
              <div className="ad-detail-grid__full">
                <dt>Next step (sample)</dt>
                <dd>{application.nextStep}</dd>
              </div>
            </dl>
          </DashboardPanel>

          <DashboardPanel
            title="Documents"
            description="Sample document checklist for this demo application."
          >
            <ul className="ad-document-list">
              {documents.map((document) => (
                <li key={document.name}>
                  <span className="ad-document-list__icon" aria-hidden="true">
                    <FileText size={17} />
                  </span>
                  <div>
                    <strong>{document.name}</strong>
                    <span>Sample document</span>
                  </div>
                  <StatusBadge status={document.status} />
                </li>
              ))}
            </ul>
            <p className="bd-panel-text ad-document-note">
              <Info size={14} aria-hidden="true" />
              Document upload and verification are not connected in this demo.
            </p>
          </DashboardPanel>
        </div>

        <div className="dash-stack">
          <DashboardPanel
            title="Update application status"
            description="Preview the status controls. No change is saved."
          >
            <form className="dash-form" onSubmit={handleStatusSubmit}>
              <div className="dash-field">
                <label htmlFor="admin-status">New status</label>
                <select
                  id="admin-status"
                  className="dash-select"
                  value={nextStatus}
                  onChange={(event) => {
                    setNextStatus(event.target.value);
                    setNotice('');
                  }}
                >
                  {DEMO_APPLICATION_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
                <span className="dash-field__hint">
                  Current sample status: {application.status}
                </span>
              </div>

              <div className="dash-field">
                <label htmlFor="admin-note">Admin note (sample)</label>
                <textarea
                  id="admin-note"
                  className="dash-textarea"
                  rows={3}
                  placeholder="Add a sample note for preview"
                  value={adminNote}
                  onChange={(event) => {
                    setAdminNote(event.target.value);
                    setNotice('');
                  }}
                />
                <span className="dash-field__hint">
                  Notes are not stored or submitted.
                </span>
              </div>

              <button
                type="submit"
                className="dash-btn dash-btn--primary dash-btn--block"
              >
                <Save size={16} aria-hidden="true" />
                Update status (demo)
              </button>
            </form>
          </DashboardPanel>
        </div>
      </div>
    </>
  );
}
