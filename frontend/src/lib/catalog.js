import { supabase } from './supabase.js';
import { formatInr } from '../utils/format.js';

// Data access for the scheme catalogue. Public read access is limited by
// database RLS policies. Table privileges only allow SELECT on the three
// catalogue tables. No admin write path is exposed here.

const SCHEME_COLUMNS =
  'id, scheme_name, scheme_type, description, loan_min, loan_max, interest_rate_min, interest_rate_max, repayment_period_months, moratorium_months, income_limit, eligibility_description, required_documents, official_source_url, is_active, created_at, updated_at';

const RULE_COLUMNS =
  'id, scheme_id, rule_name, rule_type, rule_description, rule_config, is_mandatory, created_at';

const PARTNER_COLUMNS =
  'id, partner_name, partner_type, state, district, address, pincode, phone, email, latitude, longitude, is_verified, is_active, created_at';

function toNumber(value) {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function formatDate(value) {
  if (!value) {
    return '—';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '—';
  }

  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function markerPosition(latitude, longitude) {
  // Convert stored latitude and longitude to an approximate position on the
  // illustrative India map. The map is for layout preview only.
  if (latitude === null || longitude === null) {
    return { mapX: 50, mapY: 55 };
  }

  const x = 15 + ((longitude - 68) / 29) * 70;
  const y = 5 + ((37 - latitude) / 29) * 90;

  return {
    mapX: Math.min(92, Math.max(8, Math.round(x * 10) / 10)),
    mapY: Math.min(92, Math.max(8, Math.round(y * 10) / 10)),
  };
}

export function getCatalogError(error) {
  const message = error?.message || '';

  if (error?.message === 'SUPABASE_NOT_CONFIGURED') {
    return 'Database connection is not set up. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to the project environment.';
  }

  if (/Failed to fetch|NetworkError|Load failed/i.test(message)) {
    return 'Could not reach the database service. Check your internet connection and try again.';
  }

  if (error?.code === '42501' || /permission denied/i.test(message)) {
    return 'The database did not allow this read. Check the table privileges and RLS policies.';
  }

  return 'Could not load records from the database. Try again.';
}

export function mapEligibilityRule(row) {
  const config =
    row.rule_config && typeof row.rule_config === 'object'
      ? row.rule_config
      : {};

  return {
    id: row.id,
    schemeId: row.scheme_id,
    name: row.rule_name,
    type: row.rule_type,
    description: row.rule_description ?? '',
    config,
    isMandatory: row.is_mandatory !== false,
    createdAt: row.created_at,
  };
}

export function mapScheme(row, rules = []) {
  const minAmount = toNumber(row.loan_min) ?? 0;
  const maxAmount = toNumber(row.loan_max) ?? minAmount;
  const minRate = toNumber(row.interest_rate_min);
  const maxRate = toNumber(row.interest_rate_max);
  const interestRate = minRate ?? maxRate ?? 0;
  const incomeLimit = toNumber(row.income_limit);
  const verified = Boolean(row.official_source_url);
  const mappedRules = rules.map(mapEligibilityRule);

  const beneficiaryRule = mappedRules.find(
    (rule) => rule.type === 'beneficiary_category',
  );
  const stateRule = mappedRules.find((rule) => rule.type === 'state');

  const beneficiaryCategories = Array.isArray(beneficiaryRule?.config?.allowed)
    ? beneficiaryRule.config.allowed
    : [];
  const stateAllowed = Array.isArray(stateRule?.config?.allowed)
    ? stateRule.config.allowed
    : [];

  let rateText = 'Not provided';

  if (minRate !== null && maxRate !== null) {
    rateText =
      minRate === maxRate
        ? `${minRate}% p.a.`
        : `${minRate}%–${maxRate}% p.a.`;
  } else if (minRate !== null) {
    rateText = `${minRate}% p.a.`;
  } else if (maxRate !== null) {
    rateText = `${maxRate}% p.a.`;
  }

  const tenure = row.repayment_period_months
    ? `${row.repayment_period_months} months`
    : 'Not provided';
  const sampleSuffix = verified ? '' : ' (sample)';

  return {
    id: row.id,
    name: row.scheme_name,
    category: row.scheme_type,
    summary: row.description?.trim() || 'No description is stored yet.',
    minAmount,
    maxAmount,
    supportText:
      minAmount > 0
        ? `${formatInr(minAmount)} – ${formatInr(maxAmount)}`
        : formatInr(maxAmount),
    interestRate,
    interestRateMin: minRate,
    interestRateMax: maxRate,
    rateText,
    repaymentMonths: row.repayment_period_months ?? null,
    tenure,
    moratoriumMonths: row.moratorium_months ?? 0,
    incomeLimit,
    incomeRequirement:
      incomeLimit !== null
        ? `Annual family income up to ${formatInr(incomeLimit)}${sampleSuffix}`
        : 'No income limit is stored yet.',
    eligibilityDescription:
      row.eligibility_description?.trim() ||
      'No eligibility description is stored for this scheme yet.',
    requiredDocuments: Array.isArray(row.required_documents)
      ? row.required_documents
      : [],
    officialSourceUrl: row.official_source_url || null,
    officialSource: row.official_source_url || 'Information not verified yet.',
    status: row.is_active ? 'Published' : 'Draft',
    isActive: Boolean(row.is_active),
    verified,
    isSample: !verified,
    beneficiaryCategories,
    stateAllowed,
    rules: mappedRules,
    updated: formatDate(row.updated_at),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapPartner(row) {
  const latitude = toNumber(row.latitude);
  const longitude = toNumber(row.longitude);
  const position = markerPosition(latitude, longitude);
  const isVerified = Boolean(row.is_verified);
  const isActive = Boolean(row.is_active);
  const email = row.email?.trim() || '';
  const isSample =
    /^sample\b/i.test(row.partner_name ?? '') ||
    email.toLowerCase().endsWith('@example.test');

  return {
    id: row.id,
    name: row.partner_name,
    type: row.partner_type,
    state: row.state?.trim() || 'State not provided',
    city: row.district?.trim() || 'District not provided',
    address: row.address?.trim() || 'Address not officially published.',
    pincode: row.pincode?.trim() || '',
    phone: row.phone?.trim() || '',
    email,
    latitude,
    longitude,
    mapX: position.mapX,
    mapY: position.mapY,
    isVerified,
    isActive,
    status: isVerified && isActive ? 'Active' : 'Pending',
    isSample,
    createdAt: row.created_at,
  };
}

export async function fetchSchemes() {
  if (!supabase) {
    throw new Error('SUPABASE_NOT_CONFIGURED');
  }

  const [schemesResult, rulesResult] = await Promise.all([
    supabase
      .from('schemes')
      .select(SCHEME_COLUMNS)
      .eq('is_active', true)
      .order('scheme_name', { ascending: true }),
    supabase
      .from('eligibility_rules')
      .select(RULE_COLUMNS)
      .order('created_at', { ascending: true }),
  ]);

  if (schemesResult.error) {
    throw schemesResult.error;
  }

  if (rulesResult.error) {
    throw rulesResult.error;
  }

  const schemeRows = schemesResult.data ?? [];
  const schemeIds = new Set(schemeRows.map((row) => row.id));
  const rulesByScheme = new Map();

  for (const ruleRow of rulesResult.data ?? []) {
    if (!schemeIds.has(ruleRow.scheme_id)) {
      continue;
    }

    const list = rulesByScheme.get(ruleRow.scheme_id) ?? [];
    list.push(ruleRow);
    rulesByScheme.set(ruleRow.scheme_id, list);
  }

  return schemeRows.map((row) => mapScheme(row, rulesByScheme.get(row.id) ?? []));
}

export async function fetchPartners() {
  if (!supabase) {
    throw new Error('SUPABASE_NOT_CONFIGURED');
  }

  const { data, error } = await supabase
    .from('channel_partners')
    .select(PARTNER_COLUMNS)
    .eq('is_verified', true)
    .eq('is_active', true)
    .order('partner_name', { ascending: true });

  if (error) {
    throw error;
  }

  return (data ?? []).map(mapPartner);
}
