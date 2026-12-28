import { useState } from 'react';
import { Building2, Pencil, Plus, Search, X } from 'lucide-react';
import DashboardNotice from '../../components/dashboard/DashboardNotice.jsx';
import DashboardPanel from '../../components/dashboard/DashboardPanel.jsx';
import PageHeader from '../../components/dashboard/PageHeader.jsx';
import StatusBadge from '../../components/dashboard/StatusBadge.jsx';
import {
  DEMO_PARTNERS,
  PARTNER_TYPES,
} from '../../data/dashboardDemo.js';
import usePageTitle from '../../hooks/usePageTitle.js';

const STATUS_FILTERS = ['All', 'Active', 'Pending'];
const FOCUS_OPTIONS = ['Micro Finance', 'Term Loan', 'Education Loan'];

const EMPTY_EDITOR = {
  name: '',
  type: 'SCA',
  status: 'Pending',
  city: '',
  state: '',
  focus: ['Micro Finance'],
  services: '',
  languages: 'English, Hindi',
  address: 'Address not officially published.',
  website: 'Information not verified yet.',
};

export default function ManagePartnersPage() {
  usePageTitle('Manage Channel Partners | StartupGrowth');

  const [partners, setPartners] = useState(DEMO_PARTNERS);
  const [statusFilter, setStatusFilter] = useState('All');
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState('');
  const [editor, setEditor] = useState(null);
  const [editorError, setEditorError] = useState('');

  const normalizedQuery = query.trim().toLowerCase();
  const filteredPartners = partners.filter((partner) => {
    const matchesStatus =
      statusFilter === 'All' || partner.status === statusFilter;
    const matchesQuery =
      !normalizedQuery ||
      [
        partner.name,
        partner.id,
        partner.city,
        partner.state,
        partner.services,
        ...partner.focus,
      ]
        .join(' ')
        .toLowerCase()
        .includes(normalizedQuery);

    return matchesStatus && matchesQuery;
  });

  function resetFilters() {
    setStatusFilter('All');
    setQuery('');
  }

  function openAddEditor() {
    setEditor({ mode: 'add', data: { ...EMPTY_EDITOR, focus: ['Micro Finance'] } });
    setEditorError('');
    setNotice('');
  }

  function openEditEditor(partner) {
    setEditor({
      mode: 'edit',
      id: partner.id,
      data: {
        name: partner.name,
        type: partner.type ?? 'SCA',
        status: partner.status,
        city: partner.city,
        state: partner.state,
        focus: partner.focus ?? [],
        services: partner.services ?? '',
        languages: partner.languages ?? '',
        address: partner.address ?? 'Address not officially published.',
        website: partner.website ?? 'Information not verified yet.',
      },
    });
    setEditorError('');
    setNotice('');
  }

  function updateEditorField(field) {
    return (event) => {
      setEditor((current) => ({
        ...current,
        data: { ...current.data, [field]: event.target.value },
      }));
      setEditorError('');
    };
  }

  function toggleEditorFocus(item) {
    setEditor((current) => {
      const active = current.data.focus.includes(item);
      const focus = active
        ? current.data.focus.filter((value) => value !== item)
        : [...current.data.focus, item];
      return { ...current, data: { ...current.data, focus } };
    });
  }

  function handleEditorSubmit(event) {
    event.preventDefault();
    const data = editor.data;

    if (data.name.trim().length < 3) {
      setEditorError('Enter a partner name of at least 3 characters.');
      return;
    }

    if (!data.city.trim() || !data.state.trim()) {
      setEditorError('Enter both a city or district and a state.');
      return;
    }

    if (data.focus.length === 0) {
      setEditorError('Select at least one focus area.');
      return;
    }

    if (editor.mode === 'edit') {
      setPartners((current) =>
        current.map((partner) =>
          partner.id === editor.id
            ? {
                ...partner,
                name: data.name.trim(),
                type: data.type,
                status: data.status,
                city: data.city.trim(),
                state: data.state.trim(),
                focus: data.focus,
                services: data.services.trim() || 'Sample support',
                languages: data.languages.trim(),
                address: data.address.trim() || 'Address not officially published.',
                website: data.website.trim() || 'Information not verified yet.',
                updated: '24 Dec 2026',
              }
            : partner,
        ),
      );
      setNotice(
        `Demo preview: "${data.name.trim()}" was updated on this page only. Changes are not saved or published.`,
      );
    } else {
      const nextNumber = String(partners.length + 1).padStart(2, '0');
      const newPartner = {
        id: `DEMO-P-${nextNumber}`,
        name: data.name.trim(),
        type: data.type,
        status: data.status,
        city: data.city.trim(),
        state: data.state.trim(),
        focus: data.focus,
        services: data.services.trim() || 'Sample support',
        languages: data.languages.trim(),
        email: `partner.demo${nextNumber}@example.test`,
        referrals: 0,
        address: data.address.trim() || 'Address not officially published.',
        website: data.website.trim() || 'Information not verified yet.',
        mapX: 50,
        mapY: 55,
        updated: '24 Dec 2026',
      };
      setPartners((current) => [newPartner, ...current]);
      setNotice(
        `Demo preview: "${data.name.trim()}" was added on this page only. It is not saved or published.`,
      );
    }

    setEditor(null);
  }

  return (
    <>
      <PageHeader
        title="Manage Channel Partners"
        description="Review sample partner listings, their focus areas and demo referral counts. Add or edit a demo partner record; no change is saved."
        actions={
          <button
            type="button"
            className="dash-btn dash-btn--primary"
            onClick={openAddEditor}
          >
            <Plus size={16} aria-hidden="true" />
            Add demo partner
          </button>
        }
      />

      <DashboardNotice>
        <strong>Demo partner records only.</strong> All organisations and
        contacts below are fictional sample data. They are not real authorised
        channel partners. Addresses and websites stay unpublished or
        unverified.
      </DashboardNotice>

      {notice ? (
        <DashboardNotice variant="action" role="status">
          {notice}
        </DashboardNotice>
      ) : null}

      {editor ? (
        <DashboardPanel
          title={editor.mode === 'add' ? 'Add demo partner' : `Edit ${editor.id}`}
          description="All fields are sample data. Saving updates this page only."
          action={
            <button
              type="button"
              className="dash-btn dash-btn--outline dash-btn--sm"
              onClick={() => setEditor(null)}
            >
              <X size={15} aria-hidden="true" />
              Close editor
            </button>
          }
        >
          <form className="dash-form" onSubmit={handleEditorSubmit} noValidate>
            <div className="dash-form-grid">
              <div className="dash-field dash-field--full">
                <label htmlFor="partner-editor-name">Organisation name (demo)</label>
                <input
                  id="partner-editor-name"
                  className="dash-input"
                  type="text"
                  value={editor.data.name}
                  onChange={updateEditorField('name')}
                  placeholder="Example: Demo District Support Centre"
                />
              </div>

              <div className="dash-field">
                <label htmlFor="partner-editor-type">Partner category</label>
                <select
                  id="partner-editor-type"
                  className="dash-select"
                  value={editor.data.type}
                  onChange={updateEditorField('type')}
                >
                  {PARTNER_TYPES.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="dash-field">
                <label htmlFor="partner-editor-status">Status</label>
                <select
                  id="partner-editor-status"
                  className="dash-select"
                  value={editor.data.status}
                  onChange={updateEditorField('status')}
                >
                  <option value="Active">Active</option>
                  <option value="Pending">Pending</option>
                </select>
              </div>

              <div className="dash-field">
                <label htmlFor="partner-editor-city">City or district (demo)</label>
                <input
                  id="partner-editor-city"
                  className="dash-input"
                  type="text"
                  value={editor.data.city}
                  onChange={updateEditorField('city')}
                />
              </div>

              <div className="dash-field">
                <label htmlFor="partner-editor-state">State (demo)</label>
                <input
                  id="partner-editor-state"
                  className="dash-input"
                  type="text"
                  value={editor.data.state}
                  onChange={updateEditorField('state')}
                />
              </div>

              <div className="dash-field dash-field--full">
                <fieldset className="dash-fieldset">
                  <legend>Focus areas</legend>
                  <div className="dash-chips">
                    {FOCUS_OPTIONS.map((item) => (
                      <button
                        key={item}
                        type="button"
                        className={`dash-chip${
                          editor.data.focus.includes(item) ? ' is-active' : ''
                        }`}
                        aria-pressed={editor.data.focus.includes(item)}
                        onClick={() => toggleEditorFocus(item)}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </fieldset>
              </div>

              <div className="dash-field">
                <label htmlFor="partner-editor-services">Support services (sample)</label>
                <input
                  id="partner-editor-services"
                  className="dash-input"
                  type="text"
                  value={editor.data.services}
                  onChange={updateEditorField('services')}
                  placeholder="Example: Application guidance, document check"
                />
              </div>

              <div className="dash-field">
                <label htmlFor="partner-editor-languages">Languages (sample)</label>
                <input
                  id="partner-editor-languages"
                  className="dash-input"
                  type="text"
                  value={editor.data.languages}
                  onChange={updateEditorField('languages')}
                />
              </div>

              <div className="dash-field dash-field--full">
                <label htmlFor="partner-editor-address">Address</label>
                <input
                  id="partner-editor-address"
                  className="dash-input"
                  type="text"
                  value={editor.data.address}
                  onChange={updateEditorField('address')}
                />
                <span className="dash-field__hint">
                  Keep the default until an official address is published.
                </span>
              </div>

              <div className="dash-field dash-field--full">
                <label htmlFor="partner-editor-website">Official website</label>
                <input
                  id="partner-editor-website"
                  className="dash-input"
                  type="text"
                  value={editor.data.website}
                  onChange={updateEditorField('website')}
                />
              </div>
            </div>

            {editorError ? (
              <p className="dash-field__error" role="alert">
                {editorError}
              </p>
            ) : null}

            <div className="dash-form-actions">
              <button type="submit" className="dash-btn dash-btn--primary">
                Save demo partner
              </button>
              <button
                type="button"
                className="dash-btn dash-btn--outline"
                onClick={() => setEditor(null)}
              >
                Cancel
              </button>
            </div>
          </form>
        </DashboardPanel>
      ) : null}

      <div className="dash-toolbar">
        <label className="dash-search">
          <span className="dash-sr-only">Search demo partner records</span>
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            className="dash-input"
            placeholder="Search by partner, city or focus area"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>

        <div className="dash-chips" role="group" aria-label="Filter by partner status">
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

      {filteredPartners.length > 0 ? (
        <DashboardPanel
          title="Channel partner records"
          description={`Showing ${filteredPartners.length} of ${partners.length} demo partner records.`}
          action={<span className="dash-soft-tag">Demo records</span>}
          bodyClassName="dash-panel__body--flush"
        >
          <div
            className="dash-table-wrap"
            role="region"
            aria-label="Demo channel partner records"
            tabIndex={0}
          >
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Partner</th>
                  <th>Location</th>
                  <th>Category</th>
                  <th>Focus area</th>
                  <th>Status</th>
                  <th>Sample referrals</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredPartners.map((partner) => (
                  <tr key={partner.id}>
                    <td>
                      <div className="dash-table__entity">
                        <span
                          className="dash-category-icon dash-category-icon--teal"
                          aria-hidden="true"
                        >
                          <Building2 size={17} />
                        </span>
                        <div>
                          <span className="dash-table__primary">
                            {partner.name}
                          </span>
                          <span className="dash-table__sub dash-table__mono">
                            {partner.id}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="dash-table__primary">{partner.city}</span>
                      <span className="dash-table__sub">{partner.state}</span>
                    </td>
                    <td>
                      {PARTNER_TYPES.find((item) => item.value === partner.type)
                        ?.label ?? 'Demo partner'}
                    </td>
                    <td>
                      <div className="ad-tag-row">
                        {partner.focus.map((item) => (
                          <span key={item} className="bd-tag">
                            {item}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td>
                      <StatusBadge status={partner.status} />
                    </td>
                    <td className="dash-table__amount">{partner.referrals}</td>
                    <td>
                      <button
                        type="button"
                        className="dash-btn dash-btn--outline dash-btn--sm"
                        onClick={() => openEditEditor(partner)}
                        aria-label={`Edit demo partner ${partner.name}`}
                      >
                        <Pencil size={14} aria-hidden="true" />
                        Edit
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
          <h2>No demo partners match this filter.</h2>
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
