import { useMemo, useState } from 'react';
import { AlertCircle, Calculator, Info } from 'lucide-react';
import {
  DEFAULT_EMI_INPUTS,
  EMI_LIMITS,
  calculateEmi,
  validateEmiInputs,
} from '../../utils/emi.js';
import { formatInr } from '../../utils/format.js';

function clampNumber(value, min, max, fallback) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, numeric));
}

function RangeField({
  id,
  label,
  value,
  onChange,
  min,
  max,
  step,
  suffix,
  prefix,
  sliderLabel,
  error,
  hint,
}) {
  const sliderValue = clampNumber(value, min, max, min);

  return (
    <div className="dash-field emi-field">
      <div className="emi-field__head">
        <label htmlFor={id}>{label}</label>
        <span className="emi-field__value">
          {prefix}
          {value === '' ? '—' : value}
          {suffix}
        </span>
      </div>

      <input
        type="range"
        className="emi-range"
        min={min}
        max={max}
        step={step}
        value={sliderValue}
        aria-label={sliderLabel}
        onChange={(event) => onChange(event.target.value)}
      />

      <div className="emi-number">
        {prefix ? <span aria-hidden="true">{prefix}</span> : null}
        <input
          id={id}
          className="dash-input"
          type="number"
          inputMode="decimal"
          min={min}
          max={max}
          step={step}
          value={value}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
          onChange={(event) => onChange(event.target.value)}
        />
        {suffix ? <span aria-hidden="true">{suffix}</span> : null}
      </div>

      {error ? (
        <p className="dash-field__error" id={`${id}-error`} role="alert">
          <AlertCircle size={15} aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : hint ? (
        <p className="dash-field__hint" id={`${id}-hint`}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export default function EmiCalculator() {
  const [inputs, setInputs] = useState(DEFAULT_EMI_INPUTS);

  const errors = validateEmiInputs(inputs);
  const hasErrors = Object.keys(errors).length > 0;

  const result = useMemo(() => {
    if (hasErrors) {
      return null;
    }

    return calculateEmi({
      amount: Number(inputs.amount),
      rate: Number(inputs.rate),
      months: Number(inputs.months),
      moratorium: Number(inputs.moratorium),
    });
  }, [inputs, hasErrors]);

  const commercial = useMemo(() => {
    if (hasErrors || errors.commercialRate) {
      return null;
    }

    return calculateEmi({
      amount: Number(inputs.amount),
      rate: Number(inputs.commercialRate),
      months: Number(inputs.months),
      moratorium: Number(inputs.moratorium),
    });
  }, [inputs, hasErrors, errors.commercialRate]);

  function updateField(field) {
    return (value) => {
      setInputs((current) => ({ ...current, [field]: value }));
    };
  }

  const monthlySaving =
    result && commercial ? commercial.emi - result.emi : 0;
  const interestSaving =
    result && commercial
      ? commercial.totalInterest - result.totalInterest
      : 0;

  return (
    <div className="emi-layout">
      <section
        className="dash-panel emi-controls"
        aria-labelledby="emi-controls-title"
      >
        <div className="dash-panel__header">
          <div>
            <h2 className="dash-panel__title" id="emi-controls-title">
              Loan details
            </h2>
            <p className="dash-panel__desc">
              Move a slider or type a value. The estimate updates at once.
            </p>
          </div>
          <span className="dash-soft-tag">Estimated values</span>
        </div>

        <div className="dash-panel__body">
          <div className="dash-form">
            <RangeField
              id="emi-amount"
              label="Loan amount"
              value={inputs.amount}
              onChange={updateField('amount')}
              min={EMI_LIMITS.amount.min}
              max={EMI_LIMITS.amount.max}
              step={EMI_LIMITS.amount.step}
              prefix="₹"
              sliderLabel="Loan amount slider"
              error={errors.amount}
              hint="Illustrative range: ₹10,000 to ₹20,00,000."
            />

            <RangeField
              id="emi-tenure"
              label="Repayment tenure"
              value={inputs.months}
              onChange={updateField('months')}
              min={EMI_LIMITS.months.min}
              max={EMI_LIMITS.months.max}
              step={EMI_LIMITS.months.step}
              suffix=" months"
              sliderLabel="Repayment tenure slider"
              error={errors.months}
              hint="Repayment months start after any moratorium period."
            />

            <RangeField
              id="emi-rate"
              label="Interest rate (concessional, illustrative)"
              value={inputs.rate}
              onChange={updateField('rate')}
              min={EMI_LIMITS.rate.min}
              max={EMI_LIMITS.rate.max}
              step={EMI_LIMITS.rate.step}
              suffix="% p.a."
              sliderLabel="Concessional interest rate slider"
              error={errors.rate}
              hint="Enter your own sample rate. This is not a verified scheme rate."
            />

            <RangeField
              id="emi-moratorium"
              label="Moratorium period (if applicable)"
              value={inputs.moratorium}
              onChange={updateField('moratorium')}
              min={EMI_LIMITS.moratorium.min}
              max={EMI_LIMITS.moratorium.max}
              step={EMI_LIMITS.moratorium.step}
              suffix=" months"
              sliderLabel="Moratorium period slider"
              error={errors.moratorium}
              hint="Set 0 if repayment starts straight away."
            />

            <RangeField
              id="emi-commercial-rate"
              label="Commercial bank rate (for comparison)"
              value={inputs.commercialRate}
              onChange={updateField('commercialRate')}
              min={EMI_LIMITS.commercialRate.min}
              max={EMI_LIMITS.commercialRate.max}
              step={EMI_LIMITS.commercialRate.step}
              suffix="% p.a."
              sliderLabel="Commercial bank rate slider"
              error={errors.commercialRate}
              hint="Illustrative comparison rate only. It is not a bank quote."
            />
          </div>
        </div>
      </section>

      <div className="dash-stack">
        <section
          className="dash-panel emi-result"
          aria-labelledby="emi-result-title"
          aria-live="polite"
        >
          <div className="dash-panel__header">
            <div>
              <h2 className="dash-panel__title" id="emi-result-title">
                Estimated repayment
              </h2>
              <p className="dash-panel__desc">
                Calculated from the values on the left.
              </p>
            </div>
            <span className="dash-soft-tag">Estimate only</span>
          </div>

          <div className="dash-panel__body">
            {result ? (
              <>
                <div className="bd-emi-card">
                  <span className="bd-emi-card__eyebrow">
                    Estimated monthly EMI (after moratorium)
                  </span>
                  <p className="bd-emi-card__value">{formatInr(result.emi)}</p>
                  <p className="bd-emi-card__sub">
                    For {formatInr(result.principal)} at {result.rate}% p.a.
                    over {result.months} months
                    {result.moratorium > 0
                      ? ` after a ${result.moratorium}-month moratorium`
                      : ''}
                    .
                  </p>

                  <div className="bd-emi-bar" aria-hidden="true">
                    <span style={{ width: `${result.principalPercent}%` }} />
                    <span style={{ width: `${100 - result.principalPercent}%` }} />
                  </div>
                  <div className="bd-emi-legend">
                    <span>
                      <i className="bd-emi-legend__dot bd-emi-legend__dot--principal" />
                      Principal
                    </span>
                    <span>
                      <i className="bd-emi-legend__dot bd-emi-legend__dot--interest" />
                      Interest
                    </span>
                  </div>

                  <dl className="bd-emi-breakdown">
                    <div>
                      <dt>Principal amount</dt>
                      <dd>{formatInr(result.principal)}</dd>
                    </div>
                    <div>
                      <dt>Interest during moratorium</dt>
                      <dd>{formatInr(result.moratoriumInterest)}</dd>
                    </div>
                    <div>
                      <dt>Total interest payable</dt>
                      <dd>{formatInr(result.totalInterest)}</dd>
                    </div>
                    <div>
                      <dt>Total repayment amount</dt>
                      <dd>{formatInr(result.totalPayable)}</dd>
                    </div>
                  </dl>
                </div>
              </>
            ) : (
              <div className="bd-result-empty" role="status">
                <span className="bd-result-empty__icon" aria-hidden="true">
                  <Calculator size={26} />
                </span>
                <h3>Fix the highlighted values to see an estimate.</h3>
                <p>The calculator updates when every field is valid.</p>
              </div>
            )}
          </div>
        </section>

        {result && commercial ? (
          <section
            className="dash-panel emi-compare"
            aria-labelledby="emi-compare-title"
          >
            <div className="dash-panel__header">
              <div>
                <h2 className="dash-panel__title" id="emi-compare-title">
                  Concessional rate vs commercial bank rate
                </h2>
                <p className="dash-panel__desc">
                  Both columns use the same loan amount, tenure and moratorium.
                </p>
              </div>
              <span className="dash-soft-tag">Illustrative comparison</span>
            </div>
            <div className="dash-panel__body">
              <div className="emi-compare__wrap">
                <table className="emi-compare__table">
                  <thead>
                    <tr>
                      <th scope="col">Estimate</th>
                      <th scope="col">Concessional scheme rate (sample)</th>
                      <th scope="col">Commercial bank rate (illustrative)</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <th scope="row">Annual interest rate</th>
                      <td>{result.rate}% p.a.</td>
                      <td>{commercial.rate}% p.a.</td>
                    </tr>
                    <tr>
                      <th scope="row">Estimated monthly EMI</th>
                      <td>{formatInr(result.emi)}</td>
                      <td>{formatInr(commercial.emi)}</td>
                    </tr>
                    <tr>
                      <th scope="row">Total interest payable</th>
                      <td>{formatInr(result.totalInterest)}</td>
                      <td>{formatInr(commercial.totalInterest)}</td>
                    </tr>
                    <tr>
                      <th scope="row">Total repayment amount</th>
                      <td>{formatInr(result.totalPayable)}</td>
                      <td>{formatInr(commercial.totalPayable)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <p className="emi-savings">
                <Info size={16} aria-hidden="true" />
                <span>
                  Illustrative difference: at the entered concessional rate the
                  EMI is {formatInr(Math.abs(monthlySaving))}{' '}
                  {monthlySaving >= 0 ? 'lower' : 'higher'} each month and total
                  interest is {formatInr(Math.abs(interestSaving))}{' '}
                  {interestSaving >= 0 ? 'lower' : 'higher'} over the tenure.
                </span>
              </p>
            </div>
          </section>
        ) : null}

        <section
          className="dash-panel emi-assumptions"
          aria-labelledby="emi-assumptions-title"
        >
          <div className="dash-panel__header">
            <div>
              <h2 className="dash-panel__title" id="emi-assumptions-title">
                Assumptions and notes
              </h2>
              <p className="dash-panel__desc">
                Read these before using the estimate.
              </p>
            </div>
          </div>
          <div className="dash-panel__body">
            <ul className="bd-check-list">
              <li>
                <span className="bd-check-list__mark" aria-hidden="true">
                  •
                </span>
                <span>
                  EMI uses the standard reducing-balance formula. Monthly rate =
                  annual rate ÷ 12.
                </span>
              </li>
              <li>
                <span className="bd-check-list__mark" aria-hidden="true">
                  •
                </span>
                <span>
                  Moratorium interest is treated as simple interest and added to
                  the financed principal. Repayment starts after the moratorium.
                </span>
              </li>
              <li>
                <span className="bd-check-list__mark" aria-hidden="true">
                  •
                </span>
                <span>
                  Processing fees, insurance, late charges and taxes are not
                  included.
                </span>
              </li>
              <li>
                <span className="bd-check-list__mark" aria-hidden="true">
                  •
                </span>
                <span>
                  Every rate here is an entered sample value. It is not a
                  verified government scheme rate or a bank offer. Confirm all
                  terms with the official source or an authorized channel
                  partner.
                </span>
              </li>
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
}
