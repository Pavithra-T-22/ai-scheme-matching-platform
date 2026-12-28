import PageHero from '../components/common/PageHero.jsx';
import DashboardNotice from '../components/dashboard/DashboardNotice.jsx';
import EmiCalculator from '../components/finance/EmiCalculator.jsx';
import usePageTitle from '../hooks/usePageTitle.js';

export default function EmiCalculatorPage() {
  usePageTitle('Loan & EMI Calculator | StartupGrowth');

  return (
    <>
      <PageHero
        eyebrow="Repayment planning"
        title="Loan & EMI Calculator"
        description="Estimate your monthly EMI, total repayment amount and total interest. Compare an illustrative concessional scheme rate with an illustrative commercial bank rate using sliders that update the result at once."
      />

      <section className="public-section" aria-label="EMI calculator">
        <div className="container">
          <DashboardNotice>
            <strong>Estimated calculation only.</strong> Every interest rate in
            this calculator is a sample value that you enter. It is not a
            verified government scheme rate, a bank quote or a loan offer.
            Read the assumptions below the result.
          </DashboardNotice>

          <EmiCalculator />
        </div>
      </section>
    </>
  );
}
