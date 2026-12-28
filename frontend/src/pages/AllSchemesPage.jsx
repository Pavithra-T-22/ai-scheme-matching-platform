import { useSearchParams } from 'react-router-dom';
import PageHero from '../components/common/PageHero.jsx';
import DashboardNotice from '../components/dashboard/DashboardNotice.jsx';
import SchemeExplorer from '../components/schemes/SchemeExplorer.jsx';
import usePageTitle from '../hooks/usePageTitle.js';

export default function AllSchemesPage() {
  usePageTitle('All Government Schemes | StartupGrowth');

  const [searchParams] = useSearchParams();
  const query = searchParams.get('q') ?? '';
  const category = searchParams.get('category') ?? 'All';

  return (
    <>
      <PageHero
        eyebrow="Scheme discovery"
        title="All Government Schemes"
        description="Search and filter Micro Finance, Term Loan and Education Loan schemes. Compare purpose, eligibility, income requirements, loan limits, interest rates and repayment periods in one place."
      />

      <section className="public-section" aria-label="Scheme search and results">
        <div className="container">
          <DashboardNotice>
            <strong>Check record status before you rely on it.</strong> Scheme
            records come from the project database. Records without a verified
            official source are marked as sample records. Sample records are
            fictional preview data, not verified government scheme details.
          </DashboardNotice>

          <SchemeExplorer
            mode="public"
            initialQuery={query}
            initialCategory={category}
          />
        </div>
      </section>
    </>
  );
}
