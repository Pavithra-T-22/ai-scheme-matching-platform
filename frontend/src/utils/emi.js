export const EMI_LIMITS = {
  amount: { min: 10000, max: 2000000, step: 5000 },
  rate: { min: 0.5, max: 25, step: 0.05 },
  months: { min: 6, max: 120, step: 1 },
  moratorium: { min: 0, max: 24, step: 1 },
  commercialRate: { min: 1, max: 30, step: 0.05 },
};

export const DEFAULT_EMI_INPUTS = {
  amount: '250000',
  rate: '9.5',
  months: '36',
  moratorium: '0',
  commercialRate: '11.5',
};

export function validateEmiInputs(inputs) {
  const errors = {};
  const amount = Number(inputs.amount);
  const rate = Number(inputs.rate);
  const months = Number(inputs.months);
  const moratorium = Number(inputs.moratorium);
  const commercialRate = Number(inputs.commercialRate);

  if (
    inputs.amount === '' ||
    !Number.isFinite(amount) ||
    amount < EMI_LIMITS.amount.min ||
    amount > EMI_LIMITS.amount.max
  ) {
    errors.amount = 'Enter a loan amount between ₹10,000 and ₹20,00,000.';
  }

  if (
    inputs.rate === '' ||
    !Number.isFinite(rate) ||
    rate < EMI_LIMITS.rate.min ||
    rate > EMI_LIMITS.rate.max
  ) {
    errors.rate = 'Enter an interest rate between 0.5% and 25%.';
  }

  if (
    inputs.months === '' ||
    !Number.isFinite(months) ||
    !Number.isInteger(months) ||
    months < EMI_LIMITS.months.min ||
    months > EMI_LIMITS.months.max
  ) {
    errors.months = 'Enter a whole number of months between 6 and 120.';
  }

  if (
    inputs.moratorium === '' ||
    !Number.isFinite(moratorium) ||
    !Number.isInteger(moratorium) ||
    moratorium < EMI_LIMITS.moratorium.min ||
    moratorium > EMI_LIMITS.moratorium.max
  ) {
    errors.moratorium = 'Enter a whole number of months between 0 and 24.';
  }

  if (
    inputs.commercialRate === '' ||
    !Number.isFinite(commercialRate) ||
    commercialRate < EMI_LIMITS.commercialRate.min ||
    commercialRate > EMI_LIMITS.commercialRate.max
  ) {
    errors.commercialRate = 'Enter a comparison rate between 1% and 30%.';
  }

  return errors;
}

/**
 * Estimated amortised EMI. Interest accrued during the moratorium is treated
 * as simple interest and added to the financed principal. Repayment tenure
 * starts after the moratorium.
 */
export function calculateEmi({ amount, rate, months, moratorium = 0 }) {
  const monthlyRate = rate / 12 / 100;
  const moratoriumInterest = amount * (rate / 100) * (moratorium / 12);
  const financedPrincipal = amount + moratoriumInterest;
  const emi =
    monthlyRate === 0
      ? financedPrincipal / months
      : (financedPrincipal * monthlyRate * (1 + monthlyRate) ** months) /
        ((1 + monthlyRate) ** months - 1);
  const totalPayable = emi * months;

  return {
    principal: amount,
    rate,
    months,
    moratorium,
    moratoriumInterest,
    financedPrincipal,
    emi,
    totalInterest: totalPayable - amount,
    totalPayable,
    principalPercent: totalPayable > 0 ? Math.round((amount / totalPayable) * 100) : 100,
  };
}
