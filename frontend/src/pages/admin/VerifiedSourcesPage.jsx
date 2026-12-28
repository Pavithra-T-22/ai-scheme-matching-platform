import { useState } from 'react';
import { BadgeCheck, Plus, Search, ShieldCheck, X } from 'lucide-react';
import DashboardNotice from '../../components/dashboard/DashboardNotice.jsx';
import DashboardPanel from '../../components/dashboard/DashboardPanel.jsx';
import PageHeader from '../../components/dashboard/PageHeader.jsx';
import StatusBadge from '../../components/dashboard/StatusBadge.jsx';
import {
  DEMO_SCHEMES,
  DEMO_VERIFIED_SOURCES,
} from '../../data/dashboardDemo.js';
import usePageTitle from '../../hooks/usePageTitle.js';

const STATUS_FILTERS = ['All', 'Verified', 'Pending review'];

const EMPTY_SOURCE = {
  title: '',
  publisher: '',
  schemeId: DEMO_SCHEMES[0].id,
  url: 'Not linked — demo record',
  status: 'Pending review',
};

export default function VerifiedSourcesPage() {
  usePageTitle('Verified Sources Management | StartupGrowth');

  const [sources, setSources] = useState(DEMO_VERIFIED_SOURCES);
  const [statusFilter, setStatusFilter] = useState('All');
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_SOURCE);
  const [formError, setFormError] = useState('');

  const normalizedQuery = query.trim().toLowerCase();
  const filtered = sources.filter((source) => {
    const matchesStatus =
      statusFilter === 'All' || source.status === statusFilter;
    const matchesQuery =
      !normalizedQuery ||
      [source.title, source.publisher, source.schemeName, source.url, source.id]
        .join(' ')
        .toLowerCase()
        .includes(normalizedQuery);

    return matchesStatus && matchesQuery;
  });

  function toggleStatus(id) {
    const target = sources.find((item) => item.id === id);

    if (!target) {
      return;
    }

    const nextStatus =
      target.status === 'Verified' ? 'Pending review' : 'Verified';

    setSources((current) =>
      current.map((item) =>
        item.id === id
          ? {
              ...item,
              status: nextStatus,
              verifiedOn: nextStatus === 'Verified' ? '24 Dec 2026' : '—',
            }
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
      setFormError('Enter a source title of at least 3 characters.');
      return;
    }

    if (form.publisher.trim().length < 2) {
      setFormError('Enter a publisher name. Use sample text only.');
      return;
    }

    const scheme = DEMO_SCHEMES.find((item) => item.id === form.schemeId);
    const newSource = {
      id: `DEMO-SRC-${String(sources.length + 1).padStart(2, '0')}`,
      title: form.title.trim(),
      publisher: form.publisher.trim(),
      url: form.url.trim() || 'Not linked — demo record',
      schemeName: scheme?.name ?? 'Demo scheme',
      verifiedOn: form.status === 'Verified' ? '24 Dec 2026' : '—',
      status: form.status,
    };

    setSources((current) => [newSource, ...current]);
    setShowForm(false);
    setForm(EMPTY_SOURCE);
    setFormError('');
    setNotice(
      `Demo preview: "${newSource.title}" was added on this page only. No source is verified, fetched or saved.`,
    );
  }

  return (
    <>
      <PageHeader
        title="Verified Sources Management"
        description="Track the demo source records that would support scheme data and RAG answers. Add a sample source or change its status; no change is saved."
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
            Add demo source
          </button>
        }
      />

      <DashboardNotice>
        <strong>Demo source records only.</strong> None of these entries is a
        real government publication. URLs are not linked until an official
        source is checked and added by an administrator through the secure
        backend.
      </DashboardNotice>

      {notice ? (
        <DashboardNotice variant="action" role="status">
          {notice}
        </DashboardNotice>
      ) : null}

      {showForm ? (
        <DashboardPanel
          title="Add demo source record"
          description="This adds a sample row on this page only. No URL is fetched."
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
                <label htmlFor="source-title">Source title (demo)</label>
                <input
                  id="source-title"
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
                  placeholder="Example: Demo scheme guideline note"
                />
              </div>

              <div className="dash-field">
                <label htmlFor="source-publisher">Publisher (demo)</label>
                <input
                  id="source-publisher"
                  className="dash-input"
                  type="text"
                  value={form.publisher}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      publisher: event.target.value,
                    }))
                  }
                  placeholder="Example: Demo publisher (not a government body)"
                />
              </div>

              <div className="dash-field">
                <label htmlFor="source-scheme">Linked demo scheme</label>
                <select
                  id="source-scheme"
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

              <div className="dash-field">
                <label htmlFor="source-url">Official source link</label>
                <input
                  id="source-url"
                  className="dash-input"
                  type="text"
                  value={form.url}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      url: event.target.value,
                    }))
                  }
                />
                <span className="dash-field__hint">
                  Keep &ldquo;Not linked — demo record&rdquo; until a verified
                  official link is available.
                </span>
              </div>

              <div className="dash-field">
                <label htmlFor="source-status">Status</label>
                <select
                  id="source-status"
                  className="dash-select"
                  value={form.status}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      status: event.target.value,
                    }))
                  }
                >
                  <option value="Pending review">Pending review</option>
                  <option value="Verified">Verified</option>
                </select>
              </div>
            </div>

            {formError ? (
              <p className="dash-field__error" role="alert">
                {formError}
              </p>
            ) : null}

            <div className="dash-form-actions">
              <button type="submit" className="dash-btn dash-btn--primary">
                Save demo source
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
          <span className="dash-sr-only">Search demo source records</span>
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            className="dash-input"
            placeholder="Search by title, publisher or scheme"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>

        <div className="dash-chips" role="group" aria-label="Filter by source status">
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
          title="Verified source records"
          description={`Showing ${filtered.length} of ${sources.length} demo sources.`}
          action={<span className="dash-soft-tag">Demo records</span>}
          bodyClassName="dash-panel__body--flush"
        >
          <div
            className="dash-table-wrap"
            role="region"
            aria-label="Demo verified sources"
            tabIndex={0}
          >
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Source</th>
                  <th>Linked scheme</th>
                  <th>Official link</th>
                  <th>Verified on</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((source) => (
                  <tr key={source.id}>
                    <td>
                      <div className="dash-table__entity">
                        <span
                          className="dash-category-icon dash-category-icon--teal"
                          aria-hidden="true"
                        >
                          <BadgeCheck size={17} />
                        </span>
                        <div>
                          <span className="dash-table__primary">
                            {source.title}
                          </span>
                          <span className="dash-table__sub">
                            {source.id} · {source.publisher}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td>{source.schemeName}</td>
                    <td>{source.url}</td>
                    <td>{source.verifiedOn}</td>
                    <td>
                      <StatusBadge status={source.status} />
                    </td>
                    <td>
                      <button
                        type="button"
                        className="dash-btn dash-btn--outline dash-btn--sm"
                        onClick={() => toggleStatus(source.id)}
                        aria-label={`${
                          source.status === 'Verified'
                            ? 'Mark pending review'
                            : 'Mark verified'
                        } for ${source.title}`}
                      >
                        <ShieldCheck size={14} aria-hidden="true" />
                        {source.status === 'Verified'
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
          <h2>No demo sources match this filter.</h2>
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
