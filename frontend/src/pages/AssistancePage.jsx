import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  ClipboardCheck,
  Handshake,
  Info,
  MapPin,
} from 'lucide-react';
import PageHero from '../components/common/PageHero.jsx';
import DashboardNotice from '../components/dashboard/DashboardNotice.jsx';
import DashboardPanel from '../components/dashboard/DashboardPanel.jsx';
import PageHeader from '../components/dashboard/PageHeader.jsx';
import { DataError, DataLoading } from '../components/common/DataState.jsx';
import { PARTNER_TYPES } from '../data/startupGrowthData.js';
import usePartners from '../hooks/usePartners.js';
import useSchemes from '../hooks/useSchemes.js';
import usePageTitle from '../hooks/usePageTitle.js';
import { formatInr } from '../utils/format.js';

const typeLabel = (value) =>
  PARTNER_TYPES.find((item) => item.value === value)?.label ?? value;

const GUIDANCE_STEPS = [
  'Confirm the scheme details and eligibility on the official government source first. Scheme and partner records on StartupGrowth are sample data until verified.',
  'Choose a channel partner from the stored list. Use only contact details published on an official source for a real application.',
  'Call or visit the partner office and say which scheme you need help with. Ask which documents and steps are needed.',
  'Keep your identity proof, income certificate and scheme-specific papers ready. The official scheme guideline gives the exact document list.',
  'Ask the partner to explain fees, time limits and the official application process. Do not pay cash or share OTPs, bank passwords or Aadhaar numbers with anyone.',
  'Submit the official application only through the government portal or the authorized channel partner. StartupGrowth does not accept or process official government loan applications.',
];

export default function AssistancePage({ variant = 'public' }) {
  usePageTitle('Get Scheme Assistance | StartupGrowth');

  const isBeneficiary = variant === 'beneficiary';
  const [searchParams] = useSearchParams();
  const {
    schemes,
    loading: schemesLoading,
    error: schemesError,
    reload: reloadSchemes,
  } = useSchemes();
  const {
    partners,
    loading: partnersLoading,
    error: partnersError,
    reload: reloadPartners,
  } = usePartners();
  const [selectedId, setSelectedId] = useState('');

  const requestedId = searchParams.get('scheme') ?? '';
  const requestedScheme = schemes.find((item) => item.id === requestedId);
  const scheme =
    schemes.find((item) => item.id === selectedId) ??
    requestedScheme ??
    schemes[0] ??
    null;

  const restrictedStates = (scheme?.stateAllowed ?? []).filter(
    (state) => state !== 'All India',
  );
  const statePartners =
    restrictedStates.length > 0
      ? partners.filter((partner) => restrictedStates.includes(partner.state))
      : [];
  const relevantPartners =
    restrictedStates.length > 0 && statePartners.length > 0
      ? statePartners
      : partners;
  const usedOtherStates =
    restrictedStates.length > 0 &&
    statePartners.length === 0 &&
    partners.length > 0;

  const partnersPath = isBeneficiary ? '/beneficiary/partners' : '/partners';
  const eligibilityPath = `/beneficiary/eligibility?scheme=${scheme?.id ?? ''}`;
  const matchesPath = '/beneficiary/recommended';

  return (
    <>
      {isBeneficiary ? (
        <PageHeader
          title="Get Scheme Assistance"
          description="View a matched scheme, see relevant channel partner details and learn how to approach the partner. StartupGrowth gives guidance only and does not accept or process official government loan applications."
        />
      ) : (
        <PageHero
          eyebrow="Scheme assistance"
          title="Get Scheme Assistance"
          description="View a matched scheme, see relevant channel partner details and learn how to approach the partner. StartupGrowth gives guidance only and does not accept or process official government loan applications."
        />
      )}

      <section
        className={isBeneficiary ? 'assistance-section' : 'public-section'}
        aria-label="Scheme assistance guidance"
      >
        <div className={isBeneficiary ? undefined : 'container'}>
          <DashboardNotice>
            <strong>Guidance only.</strong> StartupGrowth is an information
            platform. It does not accept, submit or process official government
            loan applications. Scheme and partner records come from the project
            database. Records marked sample are fictional preview data. Apply
            only through the official government portal or an authorized
            channel partner.
          </DashboardNotice>

          {schemesLoading ? (
            <DataLoading
              title="Loading scheme and partner records..."
              description="Reading active schemes and verified channel partners from the database."
            />
          ) : null}

          {!schemesLoading && schemesError ? (
            <DataError
              title="Scheme records could not be loaded."
              message={schemesError}
              onRetry={reloadSchemes}
            />
          ) : null}

          {!schemesLoading && !schemesError && schemes.length === 0 ? (
            <div className="dash-empty">
              <span className="dash-empty__icon" aria-hidden="true">
                <Handshake size={24} />
              </span>
              <h2>No active scheme records are stored yet.</h2>
              <p>
                Scheme assistance guidance appears here when active scheme
                records are added to the database.
              </p>
            </div>
          ) : null}

          {!schemesLoading && !schemesError && schemes.length > 0 ? (
            <>
              <DashboardPanel
                title="1. View your matched scheme"
                description="Choose a scheme from your matches or from the list. Details come from the stored scheme record."
                action={
                  <span className="dash-soft-tag">
                    {scheme?.isSample ? 'Sample record' : 'Database record'}
                  </span>
                }
              >
                <div className="dash-field">
                  <label htmlFor="assistance-scheme">Scheme</label>
                  <select
                    id="assistance-scheme"
                    className="dash-select"
                    value={scheme?.id ?? ''}
                    onChange={(event) => setSelectedId(event.target.value)}
                  >
                    {schemes.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name} · {item.category}
                      </option>
                    ))}
                  </select>
                  <span className="dash-field__hint">
                    Only active scheme records are listed. Records without a
                    verified official source are marked as sample.
                  </span>
                </div>

                {scheme ? (
                  <>
                    <dl className="ad-detail-grid">
                      <div>
                        <dt>Scheme name</dt>
                        <dd>{scheme.name}</dd>
                      </div>
                      <div>
                        <dt>Scheme category</dt>
                        <dd>{scheme.category}</dd>
                      </div>
                      <div>
                        <dt>Record status</dt>
                        <dd>
                          {scheme.isSample
                            ? 'Sample record for preview. Not a verified government scheme.'
                            : 'Stored record with an official source link.'}
                        </dd>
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
                      <div>
                        <dt>Annual family income limit</dt>
                        <dd>{scheme.incomeRequirement}</dd>
                      </div>
                      <div>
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
                      <div className="ad-detail-grid__full">
                        <dt>Eligibility information</dt>
                        <dd>{scheme.eligibilityDescription}</dd>
                      </div>
                    </dl>

                    <p className="bd-panel-text">
                      <strong>Documents listed in the scheme record:</strong>{' '}
                      {scheme.requiredDocuments.length > 0
                        ? 'StartupGrowth does not receive or store these documents in this preview.'
                        : 'No document list is stored for this scheme yet.'}
                    </p>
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
                    ) : null}

                    <div className="dash-form-actions">
                      <Link
                        to={eligibilityPath}
                        className="dash-btn dash-btn--outline"
                      >
                        <ClipboardCheck size={16} aria-hidden="true" />
                        Check eligibility
                      </Link>
                      <Link to={matchesPath} className="dash-btn dash-btn--outline">
                        View matches
                        <ArrowRight size={15} aria-hidden="true" />
                      </Link>
                    </div>
                  </>
                ) : null}
              </DashboardPanel>

              <DashboardPanel
                title="2. Relevant Channel Partners"
                description={
                  restrictedStates.length > 0
                    ? `Stored channel partners in the scheme's sample state rule (${restrictedStates.join(', ')}).`
                    : 'Active verified channel partners stored in the database.'
                }
                action={
                  <span className="dash-soft-tag">
                    {partners.length > 0 &&
                    partners.every((partner) => partner.isSample)
                      ? 'Sample directory'
                      : 'Database directory'}
                  </span>
                }
              >
                {partnersLoading ? (
                  <DataLoading
                    title="Loading channel partners..."
                    description="Reading verified active partner records from the database."
                  />
                ) : null}

                {!partnersLoading && partnersError ? (
                  <DataError
                    title="Channel partners could not be loaded."
                    message={partnersError}
                    onRetry={reloadPartners}
                  />
                ) : null}

                {!partnersLoading &&
                !partnersError &&
                relevantPartners.length > 0 ? (
                  <>
                    {usedOtherStates ? (
                      <p className="bd-panel-text">
                        <Info size={15} aria-hidden="true" /> No stored partner
                        matches the sample state rule for{' '}
                        {restrictedStates.join(', ')}. Showing all active stored
                        partners.
                      </p>
                    ) : null}

                    <div className="partner-grid">
                      {relevantPartners.map((partner) => (
                        <article key={partner.id} className="partner-card">
                          <div className="partner-card__top">
                            <span
                              className="partner-card__icon"
                              aria-hidden="true"
                            >
                              <Building2 size={21} />
                            </span>
                            <span className="dash-soft-tag">
                              {partner.isSample
                                ? 'Sample listing'
                                : 'Verified partner'}
                            </span>
                          </div>

                          <h3>{partner.name}</h3>
                          <p className="partner-card__location">
                            <MapPin size={14} aria-hidden="true" />
                            {partner.city}, {partner.state}
                          </p>
                          <p className="partner-card__type">
                            {typeLabel(partner.type)}
                          </p>

                          <dl className="partner-card__details">
                            <div>
                              <dt>Partner category</dt>
                              <dd>{typeLabel(partner.type)}</dd>
                            </div>
                            <div>
                              <dt>Address</dt>
                              <dd>{partner.address}</dd>
                            </div>
                            <div>
                              <dt>Contact details</dt>
                              <dd>
                                {partner.isSample
                                  ? 'Sample contact only: '
                                  : ''}
                                {[partner.phone, partner.email]
                                  .filter(Boolean)
                                  .join(' · ') || 'Not published'}
                              </dd>
                            </div>
                            {partner.pincode ? (
                              <div>
                                <dt>Pincode</dt>
                                <dd>{partner.pincode}</dd>
                              </div>
                            ) : null}
                          </dl>

                          <Link
                            to={partnersPath}
                            className="dash-btn dash-btn--outline dash-btn--sm partner-card__action"
                          >
                            <MapPin size={15} aria-hidden="true" />
                            Open Channel Partner Locator
                          </Link>
                        </article>
                      ))}
                    </div>
                  </>
                ) : null}

                {!partnersLoading &&
                !partnersError &&
                relevantPartners.length === 0 ? (
                  <div className="dash-empty">
                    <span className="dash-empty__icon" aria-hidden="true">
                      <Building2 size={24} />
                    </span>
                    <h2>No verified channel partner records are stored yet.</h2>
                    <p>
                      Open the Channel Partner Locator to check again later.
                    </p>
                    <Link
                      to={partnersPath}
                      className="dash-btn dash-btn--outline"
                    >
                      Open Channel Partner Locator
                    </Link>
                  </div>
                ) : null}
              </DashboardPanel>

              <DashboardPanel
                title="3. How to approach the Channel Partner"
                description="Simple steps to prepare before you contact an authorized channel partner."
                action={<span className="dash-soft-tag">Guidance only</span>}
              >
                <ol className="match-steps">
                  {GUIDANCE_STEPS.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>

                <p className="bd-panel-text">
                  <Info size={15} aria-hidden="true" /> StartupGrowth does not
                  accept or process official government loan applications. It
                  helps you find scheme information and prepare to speak with an
                  authorized channel partner.
                </p>

                <div className="dash-form-actions">
                  <Link to={partnersPath} className="dash-btn dash-btn--primary">
                    <Handshake size={16} aria-hidden="true" />
                    Open Channel Partner Locator
                  </Link>
                  <Link to="/schemes" className="dash-btn dash-btn--outline">
                    Browse government schemes
                    <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </div>
              </DashboardPanel>
            </>
          ) : null}
        </div>
      </section>
    </>
  );
}
