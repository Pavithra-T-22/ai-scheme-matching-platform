import { useMemo, useRef, useState } from 'react';
import { Building2, MapPin, Search } from 'lucide-react';
import PartnerMap from './PartnerMap.jsx';
import { DataError, DataLoading } from '../common/DataState.jsx';
import { PARTNER_TYPES } from '../../data/startupGrowthData.js';
import usePartners from '../../hooks/usePartners.js';

const typeLabel = (value) =>
  PARTNER_TYPES.find((item) => item.value === value)?.label ?? value;

export default function PartnerLocator() {
  const { partners, loading, error, reload } = usePartners();
  const [query, setQuery] = useState('');
  const [stateFilter, setStateFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [selectedId, setSelectedId] = useState('');
  const mapPanelRef = useRef(null);

  const states = useMemo(
    () => Array.from(new Set(partners.map((partner) => partner.state))).sort(),
    [partners],
  );

  if (loading) {
    return (
      <DataLoading
        title="Loading channel partners..."
        description="Reading verified active partner records from the database."
      />
    );
  }

  if (error) {
    return (
      <DataError
        title="Channel partners could not be loaded."
        message={error}
        onRetry={reload}
      />
    );
  }

  if (partners.length === 0) {
    return (
      <div className="dash-empty">
        <span className="dash-empty__icon" aria-hidden="true">
          <Building2 size={24} />
        </span>
        <h2>No verified channel partners are stored yet.</h2>
        <p>
          Only active and verified partner records are shown. Check again later.
        </p>
      </div>
    );
  }

  const normalizedQuery = query.trim().toLowerCase();
  const filteredPartners = partners.filter((partner) => {
    const matchesState =
      stateFilter === 'All' || partner.state === stateFilter;
    const matchesType = typeFilter === 'All' || partner.type === typeFilter;
    const matchesQuery =
      !normalizedQuery ||
      [
        partner.name,
        partner.city,
        partner.state,
        partner.district ?? '',
        partner.address,
        partner.pincode,
        typeLabel(partner.type),
      ]
        .join(' ')
        .toLowerCase()
        .includes(normalizedQuery);

    return matchesState && matchesType && matchesQuery;
  });

  const selectedPartner = filteredPartners.find(
    (partner) => partner.id === selectedId,
  );

  const hasActiveFilters =
    query.trim() !== '' || stateFilter !== 'All' || typeFilter !== 'All';

  const allSample = partners.every((partner) => partner.isSample);

  function resetFilters() {
    setQuery('');
    setStateFilter('All');
    setTypeFilter('All');
  }

  function handleViewLocation(partnerId) {
    setSelectedId(partnerId);
    mapPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  return (
    <div className="partner-locator">
      <div className="explorer-toolbar partner-toolbar">
        <label className="dash-search explorer-search">
          <span className="dash-sr-only">Search by state, district or partner</span>
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            className="dash-input"
            placeholder="Search by district, state or partner name"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>

        <div className="partner-filters">
          <div className="explorer-filter">
            <label htmlFor="partner-state">State</label>
            <select
              id="partner-state"
              className="dash-select"
              value={stateFilter}
              onChange={(event) => {
                setStateFilter(event.target.value);
                setSelectedId('');
              }}
            >
              <option value="All">All states</option>
              {states.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div className="explorer-filter">
            <label htmlFor="partner-type">Partner category</label>
            <select
              id="partner-type"
              className="dash-select"
              value={typeFilter}
              onChange={(event) => {
                setTypeFilter(event.target.value);
                setSelectedId('');
              }}
            >
              <option value="All">All partner categories</option>
              {PARTNER_TYPES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="dash-result-bar">
        <p className="dash-result-count">
          Showing <strong>{filteredPartners.length}</strong> of{' '}
          {partners.length} active partner record
          {partners.length === 1 ? '' : 's'}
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
            {allSample ? 'Sample directory · not verified' : 'Database records'}
          </span>
        </div>
      </div>

      <div className="partner-layout">
        <aside
          ref={mapPanelRef}
          className="dash-panel partner-map-panel"
          aria-label="Interactive partner map"
        >
          <div className="dash-panel__header">
            <div>
              <h2 className="dash-panel__title">Explore the map</h2>
              <p className="dash-panel__desc">
                Select a marker or use View Location on a partner card.
              </p>
            </div>
          </div>
          <div className="dash-panel__body">
            <PartnerMap
              partners={filteredPartners}
              selectedId={selectedId}
              onSelect={setSelectedId}
            />

            {selectedPartner ? (
              <div className="partner-map-panel__selected" role="status">
                <span className="dash-soft-tag">
                  {selectedPartner.isSample
                    ? 'Selected sample location'
                    : 'Selected partner location'}
                </span>
                <strong>{selectedPartner.name}</strong>
                <span>
                  {selectedPartner.city}, {selectedPartner.state}
                </span>
                <span>{typeLabel(selectedPartner.type)}</span>
                <span>
                  {selectedPartner.isSample
                    ? 'Marker position is illustrative only.'
                    : 'Marker position comes from stored map coordinates.'}
                </span>
              </div>
            ) : (
              <p className="partner-map-panel__hint">
                No location selected yet. Choose a marker or a partner card to
                view its location details.
              </p>
            )}
          </div>
        </aside>

        <div className="partner-results">
          {filteredPartners.length > 0 ? (
            <div className="partner-grid">
              {filteredPartners.map((partner) => (
                <article
                  key={partner.id}
                  className={`partner-card${
                    selectedId === partner.id ? ' is-selected' : ''
                  }`}
                >
                  <div className="partner-card__top">
                    <span className="partner-card__icon" aria-hidden="true">
                      <Building2 size={21} />
                    </span>
                    <span className="dash-soft-tag">
                      {partner.isSample
                        ? 'Sample listing'
                        : partner.isVerified
                          ? 'Verified partner'
                          : 'Not verified'}
                    </span>
                  </div>

                  <h3>{partner.name}</h3>
                  <p className="partner-card__location">
                    <MapPin size={14} aria-hidden="true" />
                    {partner.city}, {partner.state}
                  </p>
                  <p className="partner-card__type">{typeLabel(partner.type)}</p>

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
                        {partner.isSample ? 'Sample contact only: ' : ''}
                        {[partner.phone, partner.email].filter(Boolean).join(' · ') ||
                          'Not published'}
                      </dd>
                    </div>
                    {partner.pincode ? (
                      <div>
                        <dt>Pincode</dt>
                        <dd>{partner.pincode}</dd>
                      </div>
                    ) : null}
                    <div>
                      <dt>Record status</dt>
                      <dd>
                        {partner.isSample
                          ? 'Sample listing for preview. Not a real authorized channel partner.'
                          : 'Stored partner record'}
                      </dd>
                    </div>
                  </dl>

                  <button
                    type="button"
                    className="dash-btn dash-btn--outline dash-btn--sm partner-card__action"
                    onClick={() => handleViewLocation(partner.id)}
                    aria-pressed={selectedId === partner.id}
                  >
                    <MapPin size={15} aria-hidden="true" />
                    View Location
                  </button>
                </article>
              ))}
            </div>
          ) : (
            <div className="dash-empty">
              <span className="dash-empty__icon" aria-hidden="true">
                <Search size={24} />
              </span>
              <h2>No channel partners match these filters.</h2>
              <p>Try another state, category or search word.</p>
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
      </div>
    </div>
  );
}
