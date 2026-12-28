export const PURPOSE_OPTIONS = [
  {
    value: 'working-capital',
    label: 'Working capital or stock',
  },
  {
    value: 'equipment',
    label: 'Equipment, machinery or expansion',
  },
  {
    value: 'education',
    label: 'Higher education or course fees',
  },
  {
    value: 'skills',
    label: 'Vocational skills or short course',
  },
];

export const BENEFICIARY_CATEGORY_OPTIONS = [
  'Women entrepreneurs',
  'Micro enterprises',
  'Small businesses',
  'Small traders',
  'Artisans',
  'Home-based producers',
  'Students',
  'First-generation learners',
];

export const INDIAN_STATES = [
  'Andhra Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Delhi',
  'Gujarat',
  'Haryana',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Tamil Nadu',
  'Telangana',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
];

export function formatLakh(value) {
  if (value >= 100000) {
    const lakh = value / 100000;
    const text = Number.isInteger(lakh) ? String(lakh) : lakh.toFixed(1);
    return `₹${text} lakh`;
  }

  return `₹${value.toLocaleString('en-IN')}`;
}

function purposeLabel(value) {
  return (
    PURPOSE_OPTIONS.find((item) => item.value === value)?.label ?? value
  );
}

function evaluateRule(rule, scheme, profile) {
  const config = rule.config ?? {};
  const required = rule.isMandatory !== false;
  const label = rule.name;

  if (rule.type === 'income_limit') {
    const max = Number(config.max ?? scheme.incomeLimit);
    const income = Number(profile.annualIncome);
    const hasIncome = Number.isFinite(income) && income > 0;
    const validMax = Number.isFinite(max) && max > 0;

    if (!hasIncome || !validMax) {
      return {
        label,
        met: null,
        required,
        detail: rule.description || 'Enter your annual family income.',
      };
    }

    const met = income <= max;
    return {
      label,
      met,
      required,
      detail: met
        ? `Income is within the stored limit of ${formatLakh(max)}.`
        : `Stored income limit is ${formatLakh(max)}.`,
    };
  }

  if (rule.type === 'loan_range') {
    const min = Number(config.min ?? scheme.minAmount);
    const max = Number(config.max ?? scheme.maxAmount);
    const amount = Number(profile.amount);
    const hasAmount = Number.isFinite(amount) && amount > 0;
    const validRange =
      Number.isFinite(min) && Number.isFinite(max) && min <= max;

    if (!hasAmount || !validRange) {
      return {
        label,
        met: null,
        required,
        detail: rule.description || 'Enter the requested loan amount.',
      };
    }

    const met = amount >= min && amount <= max;
    return {
      label,
      met,
      required,
      detail: met
        ? `Requested amount is inside the stored range of ${formatLakh(min)} to ${formatLakh(max)}.`
        : `Stored range is ${formatLakh(min)} to ${formatLakh(max)}.`,
    };
  }

  if (rule.type === 'purpose') {
    const allowed = Array.isArray(config.allowed) ? config.allowed : [];

    if (!profile.purpose || allowed.length === 0) {
      return {
        label,
        met: null,
        required,
        detail: rule.description || 'Select the purpose of assistance.',
      };
    }

    const met = allowed.includes(profile.purpose);
    return {
      label,
      met,
      required,
      detail: met
        ? `Purpose matches the stored rule "${purposeLabel(profile.purpose)}".`
        : `Stored rule allows: ${allowed.map(purposeLabel).join(', ')}.`,
    };
  }

  if (rule.type === 'beneficiary_category') {
    const allowed = Array.isArray(config.allowed) ? config.allowed : [];

    if (!profile.beneficiaryCategory || allowed.length === 0) {
      return {
        label,
        met: null,
        required,
        detail: rule.description || 'Select a beneficiary category.',
      };
    }

    const met = allowed.includes(profile.beneficiaryCategory);
    return {
      label,
      met,
      required,
      detail: met
        ? `${profile.beneficiaryCategory} is listed in the stored rule.`
        : `Stored rule lists: ${allowed.join(', ')}.`,
    };
  }

  if (rule.type === 'state') {
    const allowed = Array.isArray(config.allowed) ? config.allowed : [];
    const allIndia = allowed.includes('All India');

    if (!profile.state || allowed.length === 0) {
      return {
        label,
        met: null,
        required,
        detail: rule.description || 'Select your state.',
      };
    }

    const met = allIndia || allowed.includes(profile.state);
    return {
      label,
      met,
      required,
      detail: allIndia
        ? 'Stored rule covers all Indian states.'
        : met
          ? `Stored rule includes ${profile.state}.`
          : `Stored rule is for ${allowed.join(', ')}.`,
    };
  }

  return {
    label,
    met: null,
    required: false,
    detail:
      rule.description ||
      'This stored rule type is not checked by the preview matcher.',
  };
}

/**
 * Rule-based matcher. It uses schemes and eligibility rules stored in the
 * database. No AI or RAG service is called.
 */
export function matchSchemes(schemes, profile) {
  const results = (schemes ?? []).map((scheme) => {
    const conditions = (scheme.rules ?? []).map((rule) =>
      evaluateRule(rule, scheme, profile),
    );

    const failed = conditions.filter(
      (item) => item.required && item.met === false,
    );
    const missing = conditions.filter((item) => item.met === null);
    const metCount = conditions.filter((item) => item.met === true).length;

    let status = 'Not a match';

    if (conditions.length === 0) {
      status = 'More information needed';
    } else if (missing.length > 0) {
      status = 'More information needed';
    } else if (failed.length === 0) {
      status = 'Potential match';
    } else if (failed.length === 1) {
      status = 'Partial match';
    }

    const reasons = conditions
      .filter((item) => item.met === true)
      .map((item) => item.detail);

    const missingDocuments = scheme.requiredDocuments ?? [];
    const documentText =
      missingDocuments.length > 0
        ? missingDocuments.join(', ')
        : 'No document list is stored yet';

    return {
      scheme,
      conditions,
      metCount,
      status,
      reasons,
      failed,
      missing,
      missingDocuments,
      officialSource: scheme.officialSource,
      nextSteps: [
        scheme.verified
          ? `Confirm the scheme details on the official source: ${scheme.officialSource}`
          : 'Confirm the scheme details on the official source. This stored record is not verified yet.',
        `Keep these documents ready: ${documentText}.`,
        'Open Get Scheme Assistance to prepare your questions for a channel partner.',
      ],
    };
  });

  return results.sort((a, b) => {
    const rank = {
      'Potential match': 4,
      'Partial match': 3,
      'More information needed': 2,
      'Not a match': 1,
    };
    return rank[b.status] - rank[a.status] || b.metCount - a.metCount;
  });
}
