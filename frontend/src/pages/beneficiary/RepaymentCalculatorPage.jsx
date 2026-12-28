import DashboardNotice from '../../components/dashboard/DashboardNotice.jsx';
import PageHeader from '../../components/dashboard/PageHeader.jsx';
import EmiCalculator from '../../components/finance/EmiCalculator.jsx';
import usePageTitle from '../../hooks/usePageTitle.js';

export default function RepaymentCalculatorPage() {
  usePageTitle('Loan Repayment Calculator | StartupGrowth');

  return (
    <>
      <PageHeader
        title="Loan Repayment Calculator"
        description="Use sample values to preview monthly EMIs, total interest, total repayment and a comparison with an illustrative commercial bank rate."
      />

      <DashboardNotice>
        <strong>Illustrative calculator only.</strong> The pre-filled rates and
        values are sample data. This is not a loan offer and is not connected
        to any real scheme.
      </DashboardNotice>

      <EmiCalculator />
    </>
  );
}
