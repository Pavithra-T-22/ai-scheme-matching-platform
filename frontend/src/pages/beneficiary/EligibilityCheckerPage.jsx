import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  ClipboardCheck,
  Info,
  RotateCcw,
  X,
} from 'lucide-react';
import CategoryIcon from '../../components/dashboard/CategoryIcon.jsx';
import DashboardNotice from '../../components/dashboard/DashboardNotice.jsx';
import DashboardPanel from '../../components/dashboard/DashboardPanel.jsx';
import PageHeader from '../../components/dashboard/PageHeader.jsx';
import { DataError, DataLoading } from '../../components/common/DataState.jsx';
import useSchemes from '../../hooks/useSchemes.js';
import usePageTitle from '../../hooks/usePageTitle.js';
import {
  BENEFICIARY_CATEGORY_OPTIONS,
  INDIAN_STATES,
  PURPOSE_OPTIONS,
  matchSchemes,
} from '../../utils/matching.js';

const DEFAULT_FORM = {
  schemeId: '',
  state: 'Maharashtra',
  beneficiaryCategory: 'Women entrepreneurs',
  annualIncome: '300000',
  purpose: 'working-capital',
  amount: '250000',
};

export default function EligibilityCheckerPage() {
  usePageTitle('Eligibility Checker | StartupGrowth');

  const { schemes, loading, error, reload } = useSchemes();
  const [searchParams] = useSearchParams();
  const requestedSchemeId = searchParams.get('scheme') ?? '';

  const [form, setForm] = useState(DEFAULT_FORM);
  const [checked, setChecked] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (loading || schemes.length === 0) {
      return;
    }

    if (
      requestedSchemeId &&
      schemes.some((scheme) => scheme.id === requestedSchemeId)
    ) {
      setForm((current) =>
        current.schemeId ? current : { ...current, schemeId: requestedSchemeId },
      );
    }
  }, [loading, schemes, requestedSchemeId]);

  function updateField(field) {
    return (event) => {
      setForm((current) => ({ ...current, [field]: event.target.value }));
      setChecked(false);
      setErrorMessage('');
    };
  }

  function handleSubmit(event) {
    event.preventDefault();

    const income = Number(form.annualIncome);
    const amount = Number(form.amount);

    if (!Number.isFinite(income) || income <= 0) {
      setErrorMessage('Enter a valid annual family income in rupees.');
      return;
    }

    if (!Number.isFinite(amount) || amount < 10000) {
      setErrorMessage('Enter a requested loan amount of at least ₹10,000.');
      return;
    }

    setErrorMessage('');
    setChecked(true);
  }

  function handleReset() {
    setForm(DEFAULT_FORM);
    setChecked(false);
    setErrorMessage('');
  }

  if (loading) {
    return (
      <>
        <PageHeader
          title="Eligibility Checker"
          description="Preview how a guided eligibility check works with scheme records and eligibility rules stored in the database."
        />
        <DataLoading
          title="Loading eligibility rules..."
          description="Reading scheme records and eligibility rules from the database."
        />
      </>
    );
  }

  if (error) {
    return (
      <>
        <PageHeader
          title="Eligibility Checker"
          description="Preview how a guided eligibility check works with scheme records and eligibility rules stored in the database."
        />
        <DataError
          title="Eligibility rules could not be loaded."
          message={error}
          onRetry={reload}
        />
      </>
    );
  }

  if (schemes.length === 0) {
    return (
      <>
        <PageHeader
          title="Eligibility Checker"
          description="Preview how a guided eligibility check works with scheme records and eligibility rules stored in the database."
        />
        <div className="dash-empty">
          <span className="dash-empty__icon" aria-hidden="true">
            <ClipboardCheck size={24} />
          </span>
          <h2>No active scheme records are stored yet.</h2>
          <p>Eligibility rules appear here when an active scheme has stored rules.</p>
        </div>
      </>
    );
  }

  const allResults = checked
    ? matchSchemes(schemes, {
        state: form.state,
        beneficiaryCategory: form.beneficiaryCategory,
        annualIncome: form.annualIncome,
        purpose: form.purpose,
        amount: form.amount,
      })
    : [];

  const targetResult = form.schemeId
    ? allResults.find((result) => result.scheme.id === form.schemeId)
    : null;

  const shownResults = form.schemeId
    ? targetResult
      ? [targetResult]
      : []
    : allResults
        .filter((result) =>
          ['Potential match', 'Partial match'].includes(result.status),
        )
        .slice(0, 3);

  return (
    <>
      <PageHeader
        title="Eligibility Checker"
        description="Preview how a guided eligibility check works. The check uses simple numeric and list rules stored in the database for scheme records. It does not check real eligibility."
      />

      <DashboardNotice>
        <strong>Rule-based preview only.</strong> This form does not check real
        eligibility, does not save your details and does not use an AI or RAG
        service. Records marked sample are fictional preview data. Confirm all
        details on the official government source.
      </DashboardNotice>

      <div className="dash-grid dash-grid--sidebar">
        <DashboardPanel
          title="Profile details for the check"
          description="Change these sample values to preview the layout. Nothing is saved."
        >
          <form className="dash-form" onSubmit={handleSubmit} noValidate>
            <div className="dash-form-grid">
              <div className="dash-field dash-field--full">
                <label htmlFor="eligibility-scheme">Check a specific scheme</label>
                <select
                  id="eligibility-scheme"
                  className="dash-select"
                  value={form.schemeId}
                  onChange={updateField('schemeId')}
                >
                  <option value="">Show my top matches</option>
                  {schemes.map((scheme) => (
                    <option key={scheme.id} value={scheme.id}>
                      {scheme.name}
                      {scheme.isSample ? ' (sample)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="dash-field">
                <label htmlFor="eligibility-state">State</label>
                <select
                  id="eligibility-state"
                  className="dash-select"
                  value={form.state}
                  onChange={updateField('state')}
                >
                  {INDIAN_STATES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div className="dash-field">
                <label htmlFor="eligibility-category">Beneficiary category</label>
                <select
                  id="eligibility-category"
                  className="dash-select"
                  value={form.beneficiaryCategory}
                  onChange={updateField('beneficiaryCategory')}
                >
                  {BENEFICIARY_CATEGORY_OPTIONS.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div className="dash-field">
                <label htmlFor="eligibility-income">
                  Annual family income (₹, sample)
                </label>
                <input
                  id="eligibility-income"
                  className="dash-input"
                  type="number"
                  min="1"
                  step="10000"
                  inputMode="numeric"
                  value={form.annualIncome}
                  onChange={updateField('annualIncome')}
                />
              </div>

              <div className="dash-field">
                <label htmlFor="eligibility-loan">Loan need (₹, sample)</label>
                <input
                  id="eligibility-loan"
                  className="dash-input"
                  type="number"
                  min="10000"
                  step="5000"
                  inputMode="numeric"
                  value={form.amount}
                  onChange={updateField('amount')}
                />
                <span className="dash-field__hint">
                  Sample amount only. No value is sent or saved.
                </span>
              </div>

              <div className="dash-field dash-field--full">
                <label htmlFor="eligibility-purpose">Purpose of assistance</label>
                <select
                  id="eligibility-purpose"
                  className="dash-select"
                  value={form.purpose}
                  onChange={updateField('purpose')}
                >
                  {PURPOSE_OPTIONS.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {errorMessage ? (
              <p className="dash-field__error" role="alert">
                <AlertCircle size={15} aria-hidden="true" />
                <span>{errorMessage}</span>
              </p>
            ) : null}

            <div className="dash-form-actions">
              <button type="submit" className="dash-btn dash-btn--primary">
                <ClipboardCheck size={16} aria-hidden="true" />
                Preview eligibility check
              </button>
              <button
                type="button"
                className="dash-btn dash-btn--outline"
                onClick={handleReset}
              >
                <RotateCcw size={15} aria-hidden="true" />
                Reset sample
              </button>
            </div>
          </form>
        </DashboardPanel>

        <div className="dash-stack">
          <DashboardPanel
            title="Stored rule check result"
            description="Rule-based result from stored scheme records and eligibility rules."
            action={<span className="dash-soft-tag">Stored rules</span>}
          >
            {checked ? (
              <div className="bd-eligibility-result" role="status">
                <span className="bd-eligibility-result__icon" aria-hidden="true">
                  <ClipboardCheck size={22} />
                </span>
                <h3>
                  {shownResults.length > 0
                    ? `${shownResults.length} scheme${
                        shownResults.length === 1 ? '' : 's'
                      } shown for this profile.`
                    : 'No stored scheme is a strong match for this profile.'}
                </h3>
                <p>
                  Result for <strong>{form.beneficiaryCategory}</strong>,{' '}
                  {form.state}, income{' '}
                  {form.annualIncome
                    ? `₹${Number(form.annualIncome).toLocaleString('en-IN')}`
                    : '—'}{' '}
                  and amount{' '}
                  {form.amount
                    ? `₹${Number(form.amount).toLocaleString('en-IN')}`
                    : '—'}.
                </p>

                {shownResults.length > 0 ? (
                  <ul className="eligibility-results">
                    {shownResults.map((result) => (
                      <li key={result.scheme.id}>
                        <div className="eligibility-results__top">
                          <div className="eligibility-results__identity">
                            <CategoryIcon
                              category={result.scheme.category}
                              size={18}
                            />
                            <div>
                              <strong>{result.scheme.name}</strong>
                              <span>
                                {result.scheme.category} ·{' '}
                                {result.scheme.isSample
                                  ? 'Sample record'
                                  : 'Verified source'}{' '}
                                · {result.status}
                              </span>
                            </div>
                          </div>
                        </div>

                        <ul className="match-conditions">
                          {result.conditions.map((condition) => (
                            <li
                              key={condition.label}
                              className={
                                condition.met === true
                                  ? 'is-met'
                                  : condition.met === false
                                    ? 'is-failed'
                                    : 'is-missing'
                              }
                            >
                              {condition.met === true ? (
                                <Check size={14} aria-hidden="true" />
                              ) : condition.met === false ? (
                                <X size={14} aria-hidden="true" />
                              ) : (
                                <Info size={14} aria-hidden="true" />
                              )}
                              <span>
                                <strong>{condition.label}:</strong>{' '}
                                {condition.detail}
                              </span>
                            </li>
                          ))}
                        </ul>

                        <p className="eligibility-results__source">
                          <Info size={14} aria-hidden="true" />
                          Official source: {result.officialSource} · Missing
                          documents:{' '}
                          {result.missingDocuments.length > 0
                            ? result.missingDocuments.join(', ')
                            : 'No document list is stored yet.'}
                        </p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>
                    Adjust the beneficiary category, state, income, purpose or
                    amount to check other stored rules.
                  </p>
                )}

                <p className="bd-eligibility-result__note">
                  <Info size={15} aria-hidden="true" />
                  This is not a real eligibility decision. Confirm eligibility
                  and scheme details on the official government source.
                </p>
              </div>
            ) : (
              <div className="bd-result-empty">
                <span className="bd-result-empty__icon" aria-hidden="true">
                  <ClipboardCheck size={26} />
                </span>
                <h3>Your rule check result appears here.</h3>
                <p>
                  Select <strong>Preview eligibility check</strong> after
                  reviewing the fields. No data is saved.
                </p>
              </div>
            )}
          </DashboardPanel>

          <DashboardPanel title="What this preview shows">
            <ul className="bd-check-list">
              <li>
                <span className="bd-check-list__mark" aria-hidden="true">
                  •
                </span>
                <span>
                  How rule-based checks show met, unmet and missing conditions.
                </span>
              </li>
              <li>
                <span className="bd-check-list__mark" aria-hidden="true">
                  •
                </span>
                <span>
                  Official source notes and a missing document summary.
                </span>
              </li>
              <li>
                <span className="bd-check-list__mark" aria-hidden="true">
                  •
                </span>
                <span>
                  A clear note that real matching and RAG are not connected yet.
                </span>
              </li>
            </ul>
          </DashboardPanel>
        </div>
      </div>
    </>
  );
}
