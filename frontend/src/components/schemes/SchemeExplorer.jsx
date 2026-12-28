import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Search,
} from 'lucide-react';
import CategoryIcon from '../dashboard/CategoryIcon.jsx';
import { DataError, DataLoading } from '../common/DataState.jsx';
import useSchemes from '../../hooks/useSchemes.js';
import { formatInr } from '../../utils/format.js';

const INCOME_OPTIONS = [
  { value: '', label: 'Any income level' },
  { value: '200000', label: 'Up to ₹2 lakh' },
  { value: '500000', label: '₹2–5 lakh' },
  { value: '1000000', label: '₹5–10 lakh' },
  { value: '2500000', label: '₹10–25 lakh' },
];

const AMOUNT_OPTIONS = [
  { value: '', label: 'Any loan amount' },
  { value: '100000', label: 'Up to ₹1 lakh' },
  { value: '300000', label: '₹1–3 lakh' },
  { value: '500000', label: '₹3–5 lakh' },
  { value: '1000000', label: '₹5–10 lakh' },
  { value: '1500000', label: 'Above ₹10 lakh' },
];

const SORT_OPTIONS = [
  { value: 'relevance', label: 'Relevance' },
  { value: 'name', label: 'Scheme name (A–Z)' },
  { value: 'amount', label: 'Highest loan amount' },
  { value: 'rate', label: 'Lowest interest rate' },
];

export default function SchemeExplorer({
  mode = 'public',
  initialQuery = '',
  initialCategory = 'All',
}) {
  const isPublic = mode === 'public';
  const { schemes, loading, error, reload } = useSchemes();
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState(initialCategory || 'All');
  const [beneficiary, setBeneficiary] = useState('');
  const [income, setIncome] = useState('');
  const [amount, setAmount] = useState('');
  const [sort, setSort] = useState('relevance');
  const [expandedId, setExpandedId] = useState('');

  const categories = useMemo(
    () => [
      'All',
      ...Array.from(new Set(schemes.map((scheme) => scheme.category))).sort(),
    ],
    [schemes],
  );

  const beneficiaryOptions = useMemo(
    () =>
      Array.from(
        new Set(
          schemes.flatMap((scheme) => scheme.beneficiaryCategories ?? []),
        ),
      ).sort(),
    [schemes],
  );

  useEffect(() => {
    if (isPublic) {
      setQuery(initialQuery);
    }
  }, [initialQuery, isPublic]);

  useEffect(() => {
    if (isPublic) {
      setCategory(categories.includes(initialCategory) ? initialCategory : 'All');
    }
  }, [initialCategory, isPublic, categories]);

  if (loading) {
    return (
      <DataLoading
        title="Loading schemes..."
        description="Reading active scheme records and eligibility rules from the database."
      />
    );
  }

  if (error) {
    return (
      <DataError
        title="Schemes could not be loaded."
        message={error}
        onRetry={reload}
      />
    );
  }

  if (schemes.length === 0) {
    return (
      <div className="dash-empty">
        <span className="dash-empty__icon" aria-hidden="true">
          <Search size={24} />
        </span>
        <h2>No active scheme records are stored yet.</h2>
        <p>Active scheme records will appear here when an administrator adds them.</p>
      </div>
    );
  }

  const normalizedQuery = query.trim().toLowerCase();
  let filteredSchemes = schemes.filter((scheme) => {
    const matchesCategory = category === 'All' || scheme.category === category;
    const matchesBeneficiary =
      !beneficiary ||
      (scheme.beneficiaryCategories ?? []).includes(beneficiary);
    const matchesIncome =
      !income ||
      scheme.incomeLimit === null ||
      scheme.incomeLimit >= Number(income);
    const matchesAmount =
      !amount ||
      (Number(amount) >= scheme.minAmount && Number(amount) <= scheme.maxAmount);
    const matchesQuery =
      !normalizedQuery ||
      [
        scheme.name,
        scheme.summary,
        scheme.eligibilityDescription,
        scheme.id,
        scheme.category,
        ...(scheme.beneficiaryCategories ?? []),
        ...(scheme.requiredDocuments ?? []),
        ...(scheme.rules ?? []).flatMap((rule) => [
          rule.name,
          rule.description,
        ]),
      ]
        .join(' ')
        .toLowerCase()
        .includes(normalizedQuery);

    return matchesCategory && matchesBeneficiary && matchesIncome && matchesAmount && matchesQuery;
  });

  if (sort === 'name') {
    filteredSchemes = [...filteredSchemes].sort((a, b) =>
      a.name.localeCompare(b.name),
    );
  } else if (sort === 'amount') {
    filteredSchemes = [...filteredSchemes].sort(
      (a, b) => b.maxAmount - a.maxAmount,
    );
  } else if (sort === 'rate') {
    filteredSchemes = [...filteredSchemes].sort(
      (a, b) => a.interestRate - b.interestRate,
    );
  }

  const hasActiveFilters =
    query.trim() !== '' ||
    category !== 'All' ||
    beneficiary !== '' ||
    income !== '' ||
    amount !== '' ||
    sort !== 'relevance';

  const allSample = schemes.every((scheme) => scheme.isSample);

  function resetFilters() {
    setQuery('');
    setCategory('All');
    setBeneficiary('');
    setIncome('');
    setAmount('');
    setSort('relevance');
  }

  return (
    <div className="scheme-explorer">
      <div className="explorer-toolbar">
        <label className="dash-search explorer-search">
          <span className="dash-sr-only">Search schemes by name</span>
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            className="dash-input"
            placeholder="Search by scheme name, category or eligibility text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>

        <div className="dash-chips" role="group" aria-label="Filter by scheme category">
          {categories.map((item) => (
            <button
              key={item}
              type="button"
              className={`dash-chip${category === item ? ' is-active' : ''}`}
              aria-pressed={category === item}
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {isPublic ? (
        <div className="explorer-filters">
          <div className="explorer-filter">
            <label htmlFor="explorer-beneficiary">Beneficiary category</label>
            <select
              id="explorer-beneficiary"
              className="dash-select"
              value={beneficiary}
              onChange={(event) => setBeneficiary(event.target.value)}
            >
              <option value="">All beneficiary categories</option>
              {beneficiaryOptions.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div className="explorer-filter">
            <label htmlFor="explorer-income">Income eligibility</label>
            <select
              id="explorer-income"
              className="dash-select"
              value={income}
              onChange={(event) => setIncome(event.target.value)}
            >
              {INCOME_OPTIONS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <div className="explorer-filter">
            <label htmlFor="explorer-amount">Loan amount</label>
            <select
              id="explorer-amount"
              className="dash-select"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
            >
              {AMOUNT_OPTIONS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <div className="explorer-filter">
            <label htmlFor="explorer-sort">Sort matching results</label>
            <select
              id="explorer-sort"
              className="dash-select"
              value={sort}
              onChange={(event) => setSort(event.target.value)}
            >
              {SORT_OPTIONS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      ) : null}

      <div className="dash-result-bar">
        <p className="dash-result-count">
          Showing <strong>{filteredSchemes.length}</strong> of{' '}
          {schemes.length} active stored scheme{schemes.length === 1 ? '' : 's'}
        </p>
        <div className="explorer-result-actions">
          {hasActiveFilters ? (
            <button
              type="button"
              className="bottom-link-btn"
              onClick={resetFilters}
            >
              Clear all filters
            </button>
          ) : null}
          <span className="dash-soft-tag">
            {allSample ? 'Sample records · not verified' : 'Database records'}
          </span>
        </div>
      </div>

      {filteredSchemes.length > 0 ? (
        <div className="scheme-grid">
          {filteredSchemes.map((scheme) => {
            const isExpanded = expandedId === scheme.id;
            const detailsId = `scheme-details-${scheme.id}`;

            return (
              <article key={scheme.id} className="scheme-card">
                <div className="scheme-card__top">
                  <div className="scheme-card__identity">
                    <CategoryIcon category={scheme.category} />
                    <div>
                      <span className="scheme-card__category">
                        {scheme.category}
                      </span>
                      <span className="scheme-card__level">
                        Active stored scheme
                      </span>
                    </div>
                  </div>
                  <span className="dash-soft-tag">
                    {scheme.isSample ? 'Sample record' : 'Verified source'}
                  </span>
                </div>

                <h2>{scheme.name}</h2>
                <p className="scheme-card__id">{scheme.id}</p>

                <p className="scheme-card__org">
                  <strong>Record status:</strong>{' '}
                  {scheme.isSample
                    ? 'Sample record for interface preview. Not a verified government scheme.'
                    : 'This record has an official source link.'}
                </p>

                <p className="scheme-card__purpose">{scheme.summary}</p>

                {scheme.beneficiaryCategories.length > 0 ? (
                  <ul
                    className="scheme-card__beneficiaries"
                    aria-label="Eligible beneficiary categories"
                  >
                    {scheme.beneficiaryCategories.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                ) : null}

                <dl className="scheme-card__facts">
                  <div>
                    <dt>Income requirement</dt>
                    <dd>{scheme.incomeRequirement}</dd>
                  </div>
                  <div>
                    <dt>Loan amount range</dt>
                    <dd>
                      {scheme.supportText}
                      {scheme.isSample ? ' (sample)' : ''}
                    </dd>
                  </div>
                  <div>
                    <dt>Interest rate</dt>
                    <dd>
                      {scheme.rateText}
                      {scheme.isSample ? ' (sample)' : ''}
                    </dd>
                  </div>
                  <div>
                    <dt>Repayment period</dt>
                    <dd>
                      {scheme.tenure}
                      {scheme.isSample ? ' (sample)' : ''}
                    </dd>
                  </div>
                  <div className="scheme-card__facts-full">
                    <dt>Official source</dt>
                    <dd>
                      {scheme.officialSourceUrl ? (
                        <a
                          href={scheme.officialSourceUrl}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {scheme.officialSourceUrl}
                        </a>
                      ) : (
                        scheme.officialSource
                      )}
                    </dd>
                  </div>
                </dl>

                {isExpanded ? (
                  <div id={detailsId} className="scheme-card__details">
                    <h3>Scheme description</h3>
                    <p>{scheme.summary}</p>

                    <h3>Eligibility information</h3>
                    <p>{scheme.eligibilityDescription}</p>
                    {scheme.rules.length > 0 ? (
                      <ul className="bd-check-list">
                        {scheme.rules.map((rule) => (
                          <li key={rule.id}>
                            <Check size={15} aria-hidden="true" />
                            <span>
                              <strong>{rule.name}:</strong>{' '}
                              {rule.description || 'Stored eligibility rule.'}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="scheme-card__details-note">
                        No eligibility rules are stored for this scheme yet.
                      </p>
                    )}

                    <h3>Document checklist</h3>
                    {scheme.requiredDocuments.length > 0 ? (
                      <ul className="bd-check-list">
                        {scheme.requiredDocuments.map((item) => (
                          <li key={item}>
                            <span
                              className="bd-check-list__mark"
                              aria-hidden="true"
                            >
                              •
                            </span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="scheme-card__details-note">
                        No document checklist is stored for this scheme yet.
                      </p>
                    )}

                    <p className="scheme-card__details-note">
                      {scheme.isSample
                        ? 'Sample record for interface preview only. It is not a verified government scheme.'
                        : 'Details come from the stored scheme record and its official source.'}{' '}
                      Official source: {scheme.officialSource}
                    </p>
                  </div>
                ) : null}

                <div className="scheme-card__footer">
                  <button
                    type="button"
                    className="dash-btn dash-btn--outline dash-btn--sm"
                    aria-expanded={isExpanded}
                    aria-controls={detailsId}
                    onClick={() => setExpandedId(isExpanded ? '' : scheme.id)}
                  >
                    {isExpanded ? (
                      <ChevronUp size={15} aria-hidden="true" />
                    ) : (
                      <ChevronDown size={15} aria-hidden="true" />
                    )}
                    {isExpanded ? 'Hide Details' : 'View Details'}
                  </button>
                  <Link
                    to={`/beneficiary/eligibility?scheme=${scheme.id}`}
                    className="dash-btn dash-btn--primary dash-btn--sm"
                  >
                    <ClipboardCheck size={15} aria-hidden="true" />
                    Check Eligibility
                  </Link>
                </div>

                <Link
                  to={`${
                    isPublic ? '/assistance' : '/beneficiary/assistance'
                  }?scheme=${scheme.id}`}
                  className="bd-text-link scheme-card__apply"
                >
                  Get Scheme Assistance
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="dash-empty">
          <span className="dash-empty__icon" aria-hidden="true">
            <Search size={24} />
          </span>
          <h2>No schemes match these filters.</h2>
          <p>Try another category, amount or search word.</p>
          <button
            type="button"
            className="dash-btn dash-btn--outline"
            onClick={resetFilters}
          >
            Clear all filters
          </button>
        </div>
      )}
    </div>
  );
}
