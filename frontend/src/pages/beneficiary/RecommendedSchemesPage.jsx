import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Check,
  ClipboardCheck,
  Clock3,
  Info,
  RotateCcw,
  Sparkles,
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
import { formatInr } from '../../utils/format.js';

const DEFAULT_PROFILE = {
  fullName: 'Priya Nair',
  state: 'Maharashtra',
  district: 'Pune',
  beneficiaryCategory: 'Women entrepreneurs',
  annualIncome: '300000',
  purpose: 'working-capital',
  amount: '250000',
};

const STATUS_TONE = {
  'Potential match': 'success',
  'Partial match': 'warning',
  'More information needed': 'info',
  'Not a match': 'neutral',
};

const FIELD_IDS = {
  fullName: 'match-full-name',
  state: 'match-state',
  district: 'match-district',
  beneficiaryCategory: 'match-category',
  annualIncome: 'match-income',
  purpose: 'match-purpose',
  amount: 'match-amount',
};

function validateProfile(form) {
  const errors = {};

  if (form.fullName.trim().length < 2) {
    errors.fullName = 'Enter your full name.';
  }

  if (!form.state) {
    errors.state = 'Select your state.';
  }

  if (form.district.trim().length < 2) {
    errors.district = 'Enter your district.';
  }

  if (!form.beneficiaryCategory) {
    errors.beneficiaryCategory = 'Select a beneficiary category.';
  }

  const income = Number(form.annualIncome);
  if (form.annualIncome === '' || !Number.isFinite(income) || income <= 0) {
    errors.annualIncome = 'Enter a valid annual family income.';
  }

  if (!form.purpose) {
    errors.purpose = 'Select the purpose of assistance.';
  }

  const amount = Number(form.amount);
  if (
    form.amount === '' ||
    !Number.isFinite(amount) ||
    amount < 10000 ||
    amount > 5000000
  ) {
    errors.amount = 'Enter an amount between ₹10,000 and ₹50,00,000.';
  }

  return errors;
}

export default function RecommendedSchemesPage() {
  usePageTitle('Recommended Schemes | StartupGrowth');

  const { schemes, loading, error, reload } = useSchemes();
  const [form, setForm] = useState(DEFAULT_PROFILE);
  const [errors, setErrors] = useState({});
  const [results, setResults] = useState(null);

  function updateField(field) {
    return (event) => {
      setForm((current) => ({ ...current, [field]: event.target.value }));
      setErrors((current) =>
        current[field] ? { ...current, [field]: undefined } : current,
      );
      setResults(null);
    };
  }

  function handleSubmit(event) {
    event.preventDefault();

    const nextErrors = validateProfile(form);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      const firstField = Object.keys(FIELD_IDS).find((field) => nextErrors[field]);
      document.getElementById(FIELD_IDS[firstField])?.focus();
      return;
    }

    setResults(
      matchSchemes(schemes, {
        state: form.state,
        beneficiaryCategory: form.beneficiaryCategory,
        annualIncome: form.annualIncome,
        purpose: form.purpose,
        amount: form.amount,
      }),
    );
  }

  function handleReset() {
    setForm(DEFAULT_PROFILE);
    setErrors({});
    setResults(null);
  }

  const potentialCount = results
    ? results.filter((result) => result.status === 'Potential match').length
    : 0;

  if (loading) {
    return (
      <>
        <PageHeader
          title="Recommended Schemes"
          description="Build a beneficiary profile and preview rule-based scheme matching with match reasons, eligibility conditions, missing information, official document notes and next steps."
        />
        <DataLoading
          title="Loading schemes and rules..."
          description="Reading scheme records and eligibility rules from the database."
        />
      </>
    );
  }

  if (error) {
    return (
      <>
        <PageHeader
          title="Recommended Schemes"
          description="Build a beneficiary profile and preview rule-based scheme matching with match reasons, eligibility conditions, missing information, official document notes and next steps."
        />
        <DataError
          title="Schemes could not be loaded."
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
          title="Recommended Schemes"
          description="Build a beneficiary profile and preview rule-based scheme matching with match reasons, eligibility conditions, missing information, official document notes and next steps."
        />
        <div className="dash-empty">
          <span className="dash-empty__icon" aria-hidden="true">
            <Sparkles size={24} />
          </span>
          <h2>No active scheme records are stored yet.</h2>
          <p>Matching starts when active scheme records have stored eligibility rules.</p>
        </div>
      </>
    );
  }

  const allSample = schemes.every((scheme) => scheme.isSample);

  return (
    <>
      <PageHeader
        title="Recommended Schemes"
        description="Build a beneficiary profile and preview rule-based scheme matching with match reasons, eligibility conditions, missing information, document notes and next steps."
      />

      <DashboardNotice>
        <strong>Rule-based preview only.</strong> Matching uses scheme records
        and eligibility rules stored in the project database. No AI, Gemini,
        ChromaDB or RAG service is used. Records marked sample are fictional
        preview data.
      </DashboardNotice>

      <DashboardPanel
        title="Your profile for matching"
        description="All fields are pre-filled with sample data. Change them to preview different outcomes."
      >
        <form className="dash-form" onSubmit={handleSubmit} noValidate>
          <div className="dash-form-grid">
            <div className="dash-field">
              <label htmlFor="match-full-name">Full name</label>
              <input
                id="match-full-name"
                className="dash-input"
                type="text"
                value={form.fullName}
                onChange={updateField('fullName')}
                aria-invalid={errors.fullName ? 'true' : undefined}
              />
              {errors.fullName ? (
                <p className="dash-field__error" role="alert">
                  <AlertCircle size={15} aria-hidden="true" />
                  <span>{errors.fullName}</span>
                </p>
              ) : null}
            </div>

            <div className="dash-field">
              <label htmlFor="match-state">State</label>
              <select
                id="match-state"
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
              <label htmlFor="match-district">District</label>
              <input
                id="match-district"
                className="dash-input"
                type="text"
                value={form.district}
                onChange={updateField('district')}
                aria-invalid={errors.district ? 'true' : undefined}
              />
              {errors.district ? (
                <p className="dash-field__error" role="alert">
                  <AlertCircle size={15} aria-hidden="true" />
                  <span>{errors.district}</span>
                </p>
              ) : null}
            </div>

            <div className="dash-field">
              <label htmlFor="match-category">Beneficiary category</label>
              <select
                id="match-category"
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
              <label htmlFor="match-income">Annual family income (₹, sample)</label>
              <input
                id="match-income"
                className="dash-input"
                type="number"
                inputMode="numeric"
                min="1"
                step="10000"
                value={form.annualIncome}
                onChange={updateField('annualIncome')}
                aria-invalid={errors.annualIncome ? 'true' : undefined}
              />
              {errors.annualIncome ? (
                <p className="dash-field__error" role="alert">
                  <AlertCircle size={15} aria-hidden="true" />
                  <span>{errors.annualIncome}</span>
                </p>
              ) : null}
            </div>

            <div className="dash-field">
              <label htmlFor="match-amount">Requested assistance (₹, sample)</label>
              <input
                id="match-amount"
                className="dash-input"
                type="number"
                inputMode="numeric"
                min="10000"
                step="5000"
                value={form.amount}
                onChange={updateField('amount')}
                aria-invalid={errors.amount ? 'true' : undefined}
              />
              {errors.amount ? (
                <p className="dash-field__error" role="alert">
                  <AlertCircle size={15} aria-hidden="true" />
                  <span>{errors.amount}</span>
                </p>
              ) : null}
            </div>

            <div className="dash-field dash-field--full">
              <label htmlFor="match-purpose">Business or educational purpose</label>
              <select
                id="match-purpose"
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

          <div className="dash-form-actions">
            <button type="submit" className="dash-btn dash-btn--primary">
              <Sparkles size={16} aria-hidden="true" />
              Find matches
            </button>
            <button
              type="button"
              className="dash-btn dash-btn--outline"
              onClick={handleReset}
            >
              <RotateCcw size={15} aria-hidden="true" />
              Reset sample profile
            </button>
          </div>
        </form>
      </DashboardPanel>

      {results ? (
        <div className="match-results" role="status">
          <div className="match-results__head">
            <div>
              <h2>
                {potentialCount} potential match
                {potentialCount === 1 ? '' : 'es'} for this profile
              </h2>
              <p>
                Showing {results.length} scheme{results.length === 1 ? '' : 's'}.
                Sorted by rule-based fit. Informational estimate only.
              </p>
            </div>
            <span className="dash-soft-tag">
              {allSample ? 'Rule-based · sample data' : 'Rule-based · stored data'}
            </span>
          </div>

          <div className="match-list">
            {results.map((result) => {
              const { scheme } = result;
              const tone = STATUS_TONE[result.status] ?? 'neutral';

              return (
                <article
                  key={scheme.id}
                  className={`dash-panel match-card${
                    result.status === 'Not a match' ? ' is-muted' : ''
                  }`}
                >
                  <div className="dash-panel__body">
                    <div className="match-card__top">
                      <div className="scheme-card__identity">
                        <CategoryIcon category={scheme.category} size={19} />
                        <div>
                          <span className="match-card__name">{scheme.name}</span>
                          <span className="scheme-card__level">
                            {scheme.category} ·{' '}
                            {scheme.isSample ? 'Sample record' : 'Verified source'}
                          </span>
                        </div>
                      </div>
                      <span className={`match-status match-status--${tone}`}>
                        {result.status}
                      </span>
                    </div>

                    <div className="match-card__grid">
                      <div>
                        <h3>Why it matches</h3>
                        {result.reasons.length > 0 ? (
                          <ul className="bd-check-list match-reasons">
                            {result.reasons.map((reason) => (
                              <li key={reason}>
                                <Check size={15} aria-hidden="true" />
                                <span>{reason}</span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="bd-panel-text">
                            No stored rule is met for this profile yet.
                          </p>
                        )}

                        <h3>Eligibility conditions</h3>
                        {result.conditions.length > 0 ? (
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
                                  <Clock3 size={14} aria-hidden="true" />
                                )}
                                <span>
                                  <strong>{condition.label}:</strong>{' '}
                                  {condition.detail}
                                </span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="bd-panel-text">
                            No eligibility rules are stored for this scheme yet.
                          </p>
                        )}
                      </div>

                      <div>
                        <h3>Missing information</h3>
                        <ul className="match-missing">
                          {result.missing.length > 0 ? (
                            result.missing.map((item) => (
                              <li key={item.label}>
                                <Info size={14} aria-hidden="true" />
                                <span>
                                  {item.label} — not provided yet.
                                </span>
                              </li>
                            ))
                          ) : (
                            <li>
                              <Check size={14} aria-hidden="true" />
                              <span>All profile fields are filled.</span>
                            </li>
                          )}
                          <li>
                            <Info size={14} aria-hidden="true" />
                            <span>
                              Documents not provided yet:{' '}
                              {result.missingDocuments.length > 0
                                ? result.missingDocuments.join(', ')
                                : 'No document list is stored yet'}
                              .
                            </span>
                          </li>
                        </ul>

                        <h3>Official scheme document references</h3>
                        <p className="bd-panel-text">
                          {result.officialSource}{' '}
                          {scheme.isSample
                            ? 'No verified official document is linked to this sample scheme.'
                            : ''}
                        </p>

                        <h3>Recommended next steps</h3>
                        <ol className="match-steps">
                          {result.nextSteps.map((step) => (
                            <li key={step}>{step}</li>
                          ))}
                        </ol>
                      </div>
                    </div>

                    <div className="match-card__facts">
                      <span>
                        <strong>Loan range:</strong> {scheme.supportText}
                        {scheme.isSample ? ' (sample)' : ''}
                      </span>
                      <span>
                        <strong>Rate:</strong> {scheme.rateText}
                        {scheme.isSample ? ' (sample)' : ''}
                      </span>
                      <span>
                        <strong>Tenure:</strong> {scheme.tenure}
                        {scheme.isSample ? ' (sample)' : ''}
                      </span>
                      <span>
                        <strong>Requested:</strong> {formatInr(form.amount)}
                      </span>
                    </div>

                    <div className="match-card__actions">
                      <Link
                        to={`/beneficiary/eligibility?scheme=${scheme.id}`}
                        className="dash-btn dash-btn--outline dash-btn--sm"
                      >
                        <ClipboardCheck size={15} aria-hidden="true" />
                        Check eligibility
                      </Link>
                      <Link
                        to={`/beneficiary/assistance?scheme=${scheme.id}`}
                        className="dash-btn dash-btn--primary dash-btn--sm"
                      >
                        Get Scheme Assistance
                        <ArrowRight size={14} aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="dash-notice dash-notice--action dash-notice--flush">
            <Info size={17} aria-hidden="true" />
            <p>
              These results use rule-based checks on stored records. Gemini,
              LangChain, Sentence Transformers and ChromaDB are not connected.
              Always confirm eligibility and scheme details on the official
              source.
            </p>
          </div>
        </div>
      ) : (
        <div className="bd-result-empty match-empty">
          <span className="bd-result-empty__icon" aria-hidden="true">
            <Sparkles size={26} />
          </span>
          <h3>Your matches appear here.</h3>
          <p>
            Select <strong>Find matches</strong> to see potential schemes, the
            reasons for each match, missing information, document notes and next
            steps. No data leaves this page.
          </p>
        </div>
      )}
    </>
  );
}
