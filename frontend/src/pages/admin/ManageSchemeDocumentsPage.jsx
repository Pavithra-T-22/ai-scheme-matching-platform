import { useState } from 'react';
import { FileStack, Plus, Search, ShieldCheck, X } from 'lucide-react';
import DashboardNotice from '../../components/dashboard/DashboardNotice.jsx';
import DashboardPanel from '../../components/dashboard/DashboardPanel.jsx';
import PageHeader from '../../components/dashboard/PageHeader.jsx';
import StatusBadge from '../../components/dashboard/StatusBadge.jsx';
import {
  DEMO_SCHEMES,
  DEMO_SCHEME_DOCUMENTS,
} from '../../data/dashboardDemo.js';
import usePageTitle from '../../hooks/usePageTitle.js';

const STATUS_FILTERS = ['All', 'Verified', 'Pending review'];
const DOC_TYPES = ['Guidelines', 'Eligibility note', 'Checklist', 'FAQ', 'Scheme note'];

const EMPTY_DOC = {
  schemeId: DEMO_SCHEMES[0].id,
  title: '',
  docType: 'Guidelines',
  version: 'Demo v0.1',
};

export default function ManageSchemeDocumentsPage() {
  usePageTitle('Manage Scheme Documents | StartupGrowth');

  const [documents, setDocuments] = useState(DEMO_SCHEME_DOCUMENTS);
  const [statusFilter, setStatusFilter] = useState('All');
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_DOC);
  const [formError, setFormError] = useState('');

  const normalizedQuery = query.trim().toLowerCase();
  const filtered = documents.filter((document) => {
    const matchesStatus =
      statusFilter === 'All' || document.status === statusFilter;
    const matchesQuery =
      !normalizedQuery ||
      [
        document.title,
        document.schemeName,
        document.docType,
        document.id,
        document.version,
      ]
        .join(' ')
        .toLowerCase()
        .includes(normalizedQuery);

    return matchesStatus && matchesQuery;
  });

  function toggleStatus(id) {
    const target = documents.find((item) => item.id === id);

    if (!target) {
      return;
    }

    const nextStatus =
      target.status === 'Verified' ? 'Pending review' : 'Verified';

    setDocuments((current) =>
      current.map((item) =>
        item.id === id
          ? { ...item, status: nextStatus, updated: '24 Dec 2026' }
          : item,
      ),
    );
    setNotice(
      `Demo preview: "${target.title}" marked as ${nextStatus} on this page only. No change is saved.`,
    );
  }

  function handleAddSubmit(event) {
    event.preventDefault();

    if (form.title.trim().length < 3) {
      setFormError('Enter a document title of at least 3 characters.');
      return;
    }

    const scheme = DEMO_SCHEMES.find((item) => item.id === form.schemeId);
    const newDocument = {
      id: `DEMO-DOC-${String(documents.length + 1).padStart(2, '0')}`,
      schemeId: form.schemeId,
      schemeName: scheme?.name ?? 'Demo scheme',
      title: form.title.trim(),
      docType: form.docType,
      version: form.version.trim() || 'Demo v0.1',
      status: 'Pending review',
      updated: '24 Dec 2026',
    };

    setDocuments((current) => [newDocument, ...current]);
    setShowForm(false);
    setForm(EMPTY_DOC);
    setFormError('');
    setNotice(
      `Demo preview: "${newDocument.title}" was added on this page only. No file is uploaded or stored.`,
    );
  }

  return (
    <>
      <PageHeader
        title="Manage Scheme Documents"
        description="Review demo documents attached to sample schemes, add a demo record and change its review status. No real file is uploaded or stored."
        actions={
          <button
            type="button"
            className="dash-btn dash-btn--primary"
            onClick={() => {
              setShowForm(true);
              setFormError('');
              setNotice('');
            }}
          >
            <Plus size={16} aria-hidden="true" />
            Add demo document
          </button>
        }
      />

      <DashboardNotice>
        <strong>Demo document records only.</strong> No real government
        document, PDF or official file is attached. The files used for RAG will
        be added only after official verification.
      </DashboardNotice>

      {notice ? (
        <DashboardNotice variant="action" role="status">
          {notice}
        </DashboardNotice>
      ) : null}

      {showForm ? (
        <DashboardPanel
          title="Add demo document record"
          description="This creates a sample record on this page only. No upload is sent."
          action={
            <button
              type="button"
              className="dash-btn dash-btn--outline dash-btn--sm"
              onClick={() => setShowForm(false)}
            >
              <X size={15} aria-hidden="true" />
              Close
            </button>
          }
        >
          <form className="dash-form" onSubmit={handleAddSubmit} noValidate>
            <div className="dash-form-grid">
              <div className="dash-field dash-field--full">
                <label htmlFor="doc-scheme">Linked demo scheme</label>
                <select
                  id="doc-scheme"
                  className="dash-select"
                  value={form.schemeId}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      schemeId: event.target.value,
                    }))
                  }
                >
                  {DEMO_SCHEMES.map((scheme) => (
                    <option key={scheme.id} value={scheme.id}>
                      {scheme.name} (demo)
                    </option>
                  ))}
                </select>
              </div>

              <div className="dash-field dash-field--full">
                <label htmlFor="doc-title">Document title (demo)</label>
                <input
                  id="doc-title"
                  className="dash-input"
                  type="text"
                  value={form.title}
                  onChange={(event) => {
                    setForm((current) => ({
                      ...current,
                      title: event.target.value,
                    }));
                    setFormError('');
                  }}
                  placeholder="Example: Demo scheme checklist"
                />
              </div>

              <div className="dash-field">
                <label htmlFor="doc-type">Document type</label>
                <select
                  id="doc-type"
                  className="dash-select"
                  value={form.docType}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      docType: event.target.value,
                    }))
                  }
                >
                  {DOC_TYPES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div className="dash-field">
                <label htmlFor="doc-version">Version label</label>
                <input
                  id="doc-version"
                  className="dash-input"
                  type="text"
                  value={form.version}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      version: event.target.value,
                    }))
                  }
                />
              </div>
            </div>

            {formError ? (
              <p className="dash-field__error" role="alert">
                {formError}
              </p>
            ) : null}

            <div className="dash-form-actions">
              <button type="submit" className="dash-btn dash-btn--primary">
                Save demo document
              </button>
              <button
                type="button"
                className="dash-btn dash-btn--outline"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        </DashboardPanel>
      ) : null}

      <div className="dash-toolbar">
        <label className="dash-search">
          <span className="dash-sr-only">Search demo scheme documents</span>
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            className="dash-input"
            placeholder="Search by title, scheme or type"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>

        <div className="dash-chips" role="group" aria-label="Filter by document status">
          {STATUS_FILTERS.map((item) => (
            <button
              key={item}
              type="button"
              className={`dash-chip${statusFilter === item ? ' is-active' : ''}`}
              aria-pressed={statusFilter === item}
              onClick={() => setStatusFilter(item)}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {filtered.length > 0 ? (
        <DashboardPanel
          title="Scheme document records"
          description={`Showing ${filtered.length} of ${documents.length} demo documents.`}
          action={<span className="dash-soft-tag">Demo records</span>}
          bodyClassName="dash-panel__body--flush"
        >
          <div
            className="dash-table-wrap"
            role="region"
            aria-label="Demo scheme documents"
            tabIndex={0}
          >
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Document</th>
                  <th>Linked scheme</th>
                  <th>Type</th>
                  <th>Version</th>
                  <th>Status</th>
                  <th>Updated</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((document) => (
                  <tr key={document.id}>
                    <td>
                      <div className="dash-table__entity">
                        <span
                          className="dash-category-icon dash-category-icon--teal"
                          aria-hidden="true"
                        >
                          <FileStack size={17} />
                        </span>
                        <div>
                          <span className="dash-table__primary">
                            {document.title}
                          </span>
                          <span className="dash-table__sub dash-table__mono">
                            {document.id}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td>{document.schemeName}</td>
                    <td>{document.docType}</td>
                    <td>{document.version}</td>
                    <td>
                      <StatusBadge status={document.status} />
                    </td>
                    <td>{document.updated}</td>
                    <td>
                      <button
                        type="button"
                        className="dash-btn dash-btn--outline dash-btn--sm"
                        onClick={() => toggleStatus(document.id)}
                        aria-label={`${
                          document.status === 'Verified'
                            ? 'Mark pending review'
                            : 'Mark verified'
                        } for ${document.title}`}
                      >
                        <ShieldCheck size={14} aria-hidden="true" />
                        {document.status === 'Verified'
                          ? 'Mark pending'
                          : 'Mark verified'}
                      </button>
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
          <h2>No demo documents match this filter.</h2>
          <p>Try another status or clear the search text.</p>
          <button
            type="button"
            className="dash-btn dash-btn--outline"
            onClick={() => {
              setStatusFilter('All');
              setQuery('');
            }}
          >
            Clear filters
          </button>
        </div>
      )}
    </>
  );
}
