import { useState } from 'react';
import { Pencil, Plus, X } from 'lucide-react';
import DashboardNotice from '../../components/dashboard/DashboardNotice.jsx';
import DashboardPanel from '../../components/dashboard/DashboardPanel.jsx';
import PageHeader from '../../components/dashboard/PageHeader.jsx';
import StatusBadge from '../../components/dashboard/StatusBadge.jsx';
import { DEMO_ELIGIBILITY_RULES } from '../../data/dashboardDemo.js';
import usePageTitle from '../../hooks/usePageTitle.js';

const CATEGORIES = ['Micro Finance', 'Term Loan', 'Education Loan'];

const EMPTY_EDITOR = {
  schemeName: '',
  category: 'Micro Finance',
  status: 'Draft',
  criteriaText: 'Annual family income | Up to | ₹10,00,000 (sample)',
};

export default function ManageEligibilityRulesPage() {
  usePageTitle('Manage Eligibility Rules | StartupGrowth');

  const [rules, setRules] = useState(DEMO_ELIGIBILITY_RULES);
  const [selectedId, setSelectedId] = useState(DEMO_ELIGIBILITY_RULES[0].id);
  const [notice, setNotice] = useState('');
  const [editor, setEditor] = useState(null);
  const [editorError, setEditorError] = useState('');

  const selectedRule =
    rules.find((rule) => rule.id === selectedId) ?? rules[0];

  function openAddEditor() {
    setEditor({ mode: 'add', data: { ...EMPTY_EDITOR } });
    setEditorError('');
    setNotice('');
  }

  function openEditEditor() {
    setEditor({
      mode: 'edit',
      id: selectedRule.id,
      data: {
        schemeName: selectedRule.schemeName,
        category: selectedRule.category,
        status: selectedRule.status,
        criteriaText: selectedRule.criteria
          .map((item) => `${item.field} | ${item.operator} | ${item.value}`)
          .join('\n'),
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

    if (data.schemeName.trim().length < 3) {
      setEditorError('Enter a scheme name for this demo rule set.');
      return;
    }

    const lines = data.criteriaText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const criteria = lines.map((line) => {
      const [field = '', operator = '', ...rest] = line.split('|');
      return {
        field: field.trim(),
        operator: operator.trim(),
        value: rest.join('|').trim(),
      };
    });

    if (
      criteria.length === 0 ||
      criteria.some((item) => !item.field || !item.operator || !item.value)
    ) {
      setEditorError(
        'Use one criterion per line in this format: Field | Operator | Value.',
      );
      return;
    }

    if (editor.mode === 'edit') {
      setRules((current) =>
        current.map((rule) =>
          rule.id === editor.id
            ? {
                ...rule,
                schemeName: data.schemeName.trim(),
                category: data.category,
                status: data.status,
                criteria,
                updated: '24 Dec 2026',
              }
            : rule,
        ),
      );
      setNotice(
        `Demo preview: the "${data.schemeName.trim()}" rule set was updated on this page only. Changes are not saved.`,
      );
    } else {
      const newId = `DEMO-RULE-${String(rules.length + 1).padStart(2, '0')}`;
      const newRule = {
        id: newId,
        schemeId: 'DEMO-NEW',
        schemeName: data.schemeName.trim(),
        category: data.category,
        status: data.status,
        updated: '24 Dec 2026',
        criteria,
      };
      setRules((current) => [...current, newRule]);
      setSelectedId(newId);
      setNotice(
        `Demo preview: the "${data.schemeName.trim()}" rule set was added on this page only. It is not saved.`,
      );
    }

    setEditor(null);
  }

  return (
    <>
      <PageHeader
        title="Manage Eligibility Rules"
        description="Preview how admin users review and edit the sample eligibility criteria attached to each scheme. No rules are saved."
        actions={
          <button
            type="button"
            className="dash-btn dash-btn--primary"
            onClick={openAddEditor}
          >
            <Plus size={16} aria-hidden="true" />
            New rule set
          </button>
        }
      />

      <DashboardNotice>
        <strong>Demo rule sets only.</strong> Every criterion below is sample
        data for UI preview. No real eligibility rule engine is connected.
      </DashboardNotice>

      {notice ? (
        <DashboardNotice variant="action" role="status">
          {notice}
        </DashboardNotice>
      ) : null}

      {editor ? (
        <DashboardPanel
          title={
            editor.mode === 'add'
              ? 'New demo rule set'
              : `Edit ${editor.id}`
          }
          description="Use one criterion per line in this format: Field | Operator | Value."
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
                <label htmlFor="rule-editor-name">Scheme name (demo)</label>
                <input
                  id="rule-editor-name"
                  className="dash-input"
                  type="text"
                  value={editor.data.schemeName}
                  onChange={updateEditorField('schemeName')}
                />
              </div>

              <div className="dash-field">
                <label htmlFor="rule-editor-category">Category</label>
                <select
                  id="rule-editor-category"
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
                <label htmlFor="rule-editor-status">Rule status</label>
                <select
                  id="rule-editor-status"
                  className="dash-select"
                  value={editor.data.status}
                  onChange={updateEditorField('status')}
                >
                  <option value="Draft">Draft</option>
                  <option value="Active">Active</option>
                </select>
              </div>

              <div className="dash-field dash-field--full">
                <label htmlFor="rule-editor-criteria">
                  Sample criteria (one per line)
                </label>
                <textarea
                  id="rule-editor-criteria"
                  className="dash-textarea"
                  rows={5}
                  value={editor.data.criteriaText}
                  onChange={updateEditorField('criteriaText')}
                />
                <span className="dash-field__hint">
                  Example: Annual turnover | Up to | ₹10,00,000 (sample)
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
                Save demo rule set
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

      <div className="dash-grid dash-grid--sidebar-left">
        <DashboardPanel
          title="Rule sets"
          description="Select a sample rule set to review its criteria."
          action={
            <span className="dash-soft-tag">{rules.length} demo rules</span>
          }
          bodyClassName="dash-panel__body--flush"
        >
          <div className="ad-rule-list" aria-label="Demo eligibility rule sets">
            {rules.map((rule) => (
              <button
                key={rule.id}
                type="button"
                className={`ad-rule-item${
                  selectedId === rule.id ? ' is-active' : ''
                }`}
                aria-pressed={selectedId === rule.id}
                onClick={() => setSelectedId(rule.id)}
              >
                <div className="ad-rule-item__top">
                  <span className="ad-rule-item__name">{rule.schemeName}</span>
                  <StatusBadge status={rule.status} />
                </div>
                <span className="ad-rule-item__meta">
                  {rule.id} · {rule.category}
                </span>
                <span className="ad-rule-item__foot">
                  <span>{rule.criteria.length} sample criteria</span>
                  <span>Updated {rule.updated}</span>
                </span>
              </button>
            ))}
          </div>
        </DashboardPanel>

        <div className="dash-stack">
          <DashboardPanel
            title={selectedRule.schemeName}
            description={`${selectedRule.id} · ${selectedRule.category}`}
            action={<StatusBadge status={selectedRule.status} />}
          >
            <div className="ad-rule-summary">
              <div>
                <span>Sample criteria</span>
                <strong>{selectedRule.criteria.length}</strong>
              </div>
              <div>
                <span>Rule status</span>
                <strong>{selectedRule.status}</strong>
              </div>
              <div>
                <span>Last updated</span>
                <strong>{selectedRule.updated}</strong>
              </div>
            </div>

            <h3 className="ad-subheading">Sample criteria</h3>
            <ul className="ad-criteria-list">
              {selectedRule.criteria.map((criterion, index) => (
                <li key={`${criterion.field}-${index}`}>
                  <span className="ad-criteria-list__num" aria-hidden="true">
                    {index + 1}
                  </span>
                  <div>
                    <strong>{criterion.field}</strong>
                    <span>
                      {criterion.operator} · {criterion.value}
                    </span>
                  </div>
                </li>
              ))}
            </ul>

            <div className="dash-form-actions">
              <button
                type="button"
                className="dash-btn dash-btn--primary"
                onClick={openEditEditor}
              >
                <Pencil size={15} aria-hidden="true" />
                Edit sample rule set
              </button>
            </div>
          </DashboardPanel>

          <DashboardNotice variant="action" className="dash-notice--flush">
            Criteria are shown in plain language for layout review. A live rule
            editor will save verified rules through the Flask API. Numerical
            checks will run in that backend, not in the browser.
          </DashboardNotice>
        </div>
      </div>
    </>
  );
}
