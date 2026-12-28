import { Link } from 'react-router-dom';
import { ClipboardCheck } from 'lucide-react';
import DashboardNotice from '../../components/dashboard/DashboardNotice.jsx';
import PageHeader from '../../components/dashboard/PageHeader.jsx';
import SchemeExplorer from '../../components/schemes/SchemeExplorer.jsx';
import usePageTitle from '../../hooks/usePageTitle.js';

export default function FindSchemesPage() {
  usePageTitle('Find Government Schemes | StartupGrowth');

  return (
    <>
      <PageHeader
        title="Find Government Schemes"
        description="Browse Micro Finance, Term Loan and Education Loan schemes. Compare purpose, eligibility, income requirements, loan limits, rates and repayment periods."
        actions={
          <Link
            to="/beneficiary/eligibility"
            className="dash-btn dash-btn--outline"
          >
            <ClipboardCheck size={16} aria-hidden="true" />
            Check eligibility
          </Link>
        }
      />

      <DashboardNotice>
        <strong>Check record status before you rely on it.</strong> Scheme
        records come from the project database. Records without a verified
        official source are marked as sample records. Sample records are
        fictional preview data, not verified government scheme details.
      </DashboardNotice>

      <SchemeExplorer mode="beneficiary" />
    </>
  );
}
