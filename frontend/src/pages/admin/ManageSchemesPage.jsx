import { useState } from 'react';
import { Pencil, Plus, Search, X } from 'lucide-react';
import CategoryIcon from '../../components/dashboard/CategoryIcon.jsx';
import DashboardNotice from '../../components/dashboard/DashboardNotice.jsx';
import DashboardPanel from '../../components/dashboard/DashboardPanel.jsx';
import PageHeader from '../../components/dashboard/PageHeader.jsx';
import StatusBadge from '../../components/dashboard/StatusBadge.jsx';
import { DEMO_SCHEMES } from '../../data/dashboardDemo.js';
import usePageTitle from '../../hooks/usePageTitle.js';
import { formatInr } from '../../utils/format.js';

const STATUS_FILTERS = ['All', 'Published', 'Draft'];
const CATEGORIES = ['Micro Finance', 'Term Loan', 'Education Loan'];

const EMPTY_EDITOR = {
  name: '',
  category: 'Micro Finance',
  status: 'Draft',
  level: 'Central',
  state: 'All India',
  implementingOrganization: '',
  summary: '',
  purpose: '',
  beneficiaryCategories: '',
  incomeMax: '1000000',
  maxAmount: '500000',
  interestRate: '9.5',
  tenure: '12–36 months',
  officialSource: 'Information not verified yet.',
};

export default function ManageSchemesPage() {
  usePageTitle('Manage Government Schemes | StartupGrowth');

  const [schemes, setSchemes] = useState(DEMO_SCHEMES);
  const [statusFilter, setStatusFilter] = useState('All');
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState('');
  const [editor, setEditor] = useState(null);
  const [editorError, setEditorError] = useState('');

  const normalizedQuery = query.trim().toLowerCase();
  const filteredSchemes = schemes.filter((scheme) => {
    const matchesStatus =
      statusFilter === 'All' || scheme.status === statusFilter;
    const matchesQuery =
      !normalizedQuery ||
      [scheme.name, scheme.id, scheme.category, scheme.support]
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
    setEditor({ mode: 'add', data: { ...EMPTY_EDITOR } });
    setEditorError('');
    setNotice('');
  }

  function openEditEditor(scheme) {
    setEditor({
      mode: 'edit',
      id: scheme.id,
      data: {
        name: scheme.name,
        category: scheme.category,
        status: scheme.status,
        level: scheme.level ?? 'Central',
        state: scheme.state ?? 'All India',
        implementingOrganization: scheme.implementingOrganization ?? '',
        summary: scheme.summary ?? '',
        purpose: scheme.purpose ?? '',
        beneficiaryCategories: (scheme.beneficiaryCategories ?? []).join(', '),
        incomeMax: String(scheme.incomeMax ?? 1000000),
        maxAmount: String(scheme.maxAmount ?? 500000),
        interestRate: String(scheme.interestRate ?? 9.5),
        tenure: scheme.tenure ?? '12–36 months',
        officialSource: scheme.officialSource ?? 'Information not verified yet.',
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

  function handleEditorSubmit(event) {
    event.preventDefault();
    const data = editor.data;

    if (data.name.trim().length < 3) {
      setEditorError('Enter a scheme name of at least 3 characters.');
      return;
    }

    if (!data.implementingOrganization.trim()) {
      setEditorError('Enter an implementing organisation. Use sample text only.');
      return;
    }

    const categories = data.beneficiaryCategories
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);

    if (categories.length === 0) {
      setEditorError('Add at least one beneficiary category, separated by commas.');
      return;
    }

    if (Number(data.maxAmount) < 10000) {
      setEditorError('Enter a sample maximum loan amount of at least ₹10,000.');
      return;
    }

    if (editor.mode === 'edit') {
      setSchemes((current) =>
        current.map((scheme) =>
          scheme.id === editor.id
            ? {
                ...scheme,
                name: data.name.trim(),
                category: data.category,
                status: data.status,
                level: data.level,
                state: data.state.trim() || 'All India',
                implementingOrganization: data.implementingOrganization.trim(),
                summary: data.summary.trim() || 'Sample summary added in demo editor.',
                purpose: data.purpose.trim() || 'Sample purpose added in demo editor.',
                beneficiaryCategories: categories,
                incomeMax: Number(data.incomeMax),
                incomeRequirement: `Annual family income up to ${formatInr(Number(data.incomeMax))} (sample)`,
                maxAmount: Number(data.maxAmount),
                support: `${formatInr(scheme.minAmount ?? 50000)} – ${formatInr(Number(data.maxAmount))} (sample)`,
                interestRate: Number(data.interestRate),
                rate: `${data.interestRate}% p.a. (sample)`,
                tenure: data.tenure.trim(),
                repaymentPeriod: `${data.tenure.trim()} (sample)`,
                officialSource: data.officialSource.trim() || 'Information not verified yet.',
                verified: false,
                updated: '24 Dec 2026',
              }
            : scheme,
        ),
      );
      setNotice(
        `Demo preview: "${data.name.trim()}" was updated on this page only. Changes are not saved or published.`,
      );
    } else {
      const newScheme = {
        ...EMPTY_EDITOR,
        id: `DEMO-NEW-${String(schemes.length + 1).padStart(2, '0')}`,
        name: data.name.trim(),
        category: data.category,
        status: data.status,
        level: data.level,
        state: data.state.trim() || 'All India',
        implementingOrganization: data.implementingOrganization.trim(),
        summary: data.summary.trim() || 'Sample summary added in demo editor.',
        purpose: data.purpose.trim() || 'Sample purpose added in demo editor.',
        beneficiaryCategories: categories,
        incomeRequirement: `Annual family income up to ${formatInr(Number(data.incomeMax))} (sample)`,
        incomeMax: Number(data.incomeMax),
        minAmount: 50000,
        maxAmount: Number(data.maxAmount),
        support: `${formatInr(50000)} – ${formatInr(Number(data.maxAmount))} (sample)`,
        rate: `${data.interestRate}% p.a. (sample)`,
        interestRate: Number(data.interestRate),
        tenure: data.tenure.trim(),
        repaymentPeriod: `${data.tenure.trim()} (sample)`,
        tags: ['Demo editor record'],
        eligibility: ['Sample rule added in the demo editor.'],
        requiredDocuments: ['Identity proof', 'Income certificate'],
        purposeKeys: [],
        officialSource: data.officialSource.trim() || 'Information not verified yet.',
        verified: false,
        updated: '24 Dec 2026',
      };

      setSchemes((current) => [newScheme, ...current]);
      setNotice(
        `Demo preview: "${data.name.trim()}" was added on this page only. It is not saved or published.`,
      );
    }

    setEditor(null);
  }

  return (
    <>
      <PageHeader
        title="Manage Government Schemes"
        description="Review the sample scheme catalogue, add a demo record or edit sample values. No change is saved or published."
        actions={
          <button
            type="button"
            className="dash-btn dash-btn--primary"
            onClick={openAddEditor}
          >
            <Plus size={16} aria-hidden="true" />
            Add demo scheme
          </button>
        }
      />

      <DashboardNotice>
        <strong>Demo scheme records only.</strong> These names and values are
        fictional sample data. No scheme is published to a live catalogue, and
        official sources are shown as &ldquo;Information not verified yet.&rdquo;
      </DashboardNotice>

      {notice ? (
        <DashboardNotice variant="action" role="status">
          {notice}
        </DashboardNotice>
      ) : null}

      {editor ? (
        <DashboardPanel
          title={
            editor.mode === 'add' ? 'Add demo scheme' : `Edit ${editor.id}`
          }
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
                <label htmlFor="scheme-editor-name">Scheme name (demo)</label>
                <input
                  id="scheme-editor-name"
                  className="dash-input"
                  type="text"
                  value={editor.data.name}
                  onChange={updateEditorField('name')}
                  placeholder="Example: Demo Rural Enterprise Loan"
                />
              </div>

              <div className="dash-field">
                <label htmlFor="scheme-editor-category">Category</label>
                <select
                  id="scheme-editor-category"
                  className="dash-select"
                  value={editor.data.category}
                  onChange={updateEditorField('category')}
                >
                  {CATEGORIES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div className="dash-field">
                <label htmlFor="scheme-editor-status">Status</label>
                <select
                  id="scheme-editor-status"
                  className="dash-select"
                  value={editor.data.status}
                  onChange={updateEditorField('status')}
                >
                  <option value="Draft">Draft</option>
                  <option value="Published">Published</option>
                </select>
              </div>

              <div className="dash-field">
                <label htmlFor="scheme-editor-level">Government level (demo)</label>
                <select
                  id="scheme-editor-level"
                  className="dash-select"
                  value={editor.data.level}
                  onChange={updateEditorField('level')}
                >
                  <option value="Central">Central</option>
                  <option value="State">State</option>
                </select>
              </div>

              <div className="dash-field">
                <label htmlFor="scheme-editor-state">State (demo)</label>
                <input
                  id="scheme-editor-state"
                  className="dash-input"
                  type="text"
                  value={editor.data.state}
                  onChange={updateEditorField('state')}
                  placeholder="All India or a state name"
                />
              </div>

              <div className="dash-field dash-field--full">
                <label htmlFor="scheme-editor-org">
                  Implementing organisation (sample)
                </label>
                <input
                  id="scheme-editor-org"
                  className="dash-input"
                  type="text"
                  value={editor.data.implementingOrganization}
                  onChange={updateEditorField('implementingOrganization')}
                  placeholder="Example: Demo state enterprise board"
                />
              </div>

              <div className="dash-field dash-field--full">
                <label htmlFor="scheme-editor-summary">Short summary (sample)</label>
                <input
                  id="scheme-editor-summary"
                  className="dash-input"
                  type="text"
                  value={editor.data.summary}
                  onChange={updateEditorField('summary')}
                  placeholder="Example: Sample working capital support for micro units."
                />
              </div>

              <div className="dash-field dash-field--full">
                <label htmlFor="scheme-editor-purpose">Scheme purpose (sample)</label>
                <textarea
                  id="scheme-editor-purpose"
                  className="dash-textarea"
                  rows={3}
                  value={editor.data.purpose}
                  onChange={updateEditorField('purpose')}
                  placeholder="Describe the sample purpose."
                />
              </div>

              <div className="dash-field dash-field--full">
                <label htmlFor="scheme-editor-beneficiaries">
                  Eligible beneficiary categories (comma separated)
                </label>
                <input
                  id="scheme-editor-beneficiaries"
                  className="dash-input"
                  type="text"
                  value={editor.data.beneficiaryCategories}
                  onChange={updateEditorField('beneficiaryCategories')}
                  placeholder="Women entrepreneurs, Micro enterprises"
                />
              </div>

              <div className="dash-field">
                <label htmlFor="scheme-editor-income">
                  Sample income limit (₹)
                </label>
                <input
                  id="scheme-editor-income"
                  className="dash-input"
                  type="number"
                  min="1000"
                  step="10000"
                  value={editor.data.incomeMax}
                  onChange={updateEditorField('incomeMax')}
                />
              </div>

              <div className="dash-field">
                <label htmlFor="scheme-editor-amount">
                  Sample maximum loan amount (₹)
                </label>
                <input
                  id="scheme-editor-amount"
                  className="dash-input"
                  type="number"
                  min="10000"
                  step="5000"
                  value={editor.data.maxAmount}
                  onChange={updateEditorField('maxAmount')}
                />
              </div>

              <div className="dash-field">
                <label htmlFor="scheme-editor-rate">
                  Sample interest rate (% p.a.)
                </label>
                <input
                  id="scheme-editor-rate"
                  className="dash-input"
                  type="number"
                  min="0"
                  max="30"
                  step="0.05"
                  value={editor.data.interestRate}
                  onChange={updateEditorField('interestRate')}
                />
              </div>

              <div className="dash-field">
                <label htmlFor="scheme-editor-tenure">
                  Repayment period (sample)
                </label>
                <input
                  id="scheme-editor-tenure"
                  className="dash-input"
                  type="text"
                  value={editor.data.tenure}
                  onChange={updateEditorField('tenure')}
                  placeholder="Example: 12–36 months"
                />
              </div>

              <div className="dash-field dash-field--full">
                <label htmlFor="scheme-editor-source">Official source</label>
                <input
                  id="scheme-editor-source"
                  className="dash-input"
                  type="text"
                  value={editor.data.officialSource}
                  onChange={updateEditorField('officialSource')}
                />
                <span className="dash-field__hint">
                  Keep &ldquo;Information not verified yet.&rdquo; until a real
                  official source is checked and added.
                </span>
              </div>
            </div>

            {editorError ? (
              <p className="dash-field__error" role="alert">
                {editorError}
              </p>
            ) : null}

            <div className="dash-form-actions">
              <button type="submit" className="dash-btn dash-btn--primary">
                Save demo scheme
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
          <span className="dash-sr-only">Search demo scheme records</span>
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            className="dash-input"
            placeholder="Search by name, ID or category"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>

        <div className="dash-chips" role="group" aria-label="Filter by scheme status">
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

      {filteredSchemes.length > 0 ? (
        <DashboardPanel
          title="Scheme catalogue"
          description={`Showing ${filteredSchemes.length} of ${schemes.length} demo scheme records.`}
          action={<span className="dash-soft-tag">Demo records</span>}
          bodyClassName="dash-panel__body--flush"
        >
          <div
            className="dash-table-wrap"
            role="region"
            aria-label="Demo scheme catalogue"
            tabIndex={0}
          >
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Scheme</th>
                  <th>Category</th>
                  <th>Sample values</th>
                  <th>Status</th>
                  <th>Last updated</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredSchemes.map((scheme) => (
                  <tr key={scheme.id}>
                    <td>
                      <div className="dash-table__entity">
                        <CategoryIcon category={scheme.category} size={17} />
                        <div>
                          <span className="dash-table__primary">
                            {scheme.name}
                          </span>
                          <span className="dash-table__sub dash-table__mono">
                            {scheme.id}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td>{scheme.category}</td>
                    <td>
                      <span className="dash-table__primary">
                        {scheme.support}
                      </span>
                      <span className="dash-table__sub">
                        {scheme.rate} · {scheme.tenure}
                      </span>
                    </td>
                    <td>
                      <StatusBadge status={scheme.status} />
                    </td>
                    <td>{scheme.updated}</td>
                    <td>
                      <button
                        type="button"
                        className="dash-btn dash-btn--outline dash-btn--sm"
                        onClick={() => openEditEditor(scheme)}
                        aria-label={`Edit demo scheme ${scheme.name}`}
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
          <h2>No demo schemes match this filter.</h2>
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
