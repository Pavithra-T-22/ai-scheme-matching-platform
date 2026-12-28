import DashboardNotice from '../../components/dashboard/DashboardNotice.jsx';
import PageHeader from '../../components/dashboard/PageHeader.jsx';
import PartnerLocator from '../../components/partners/PartnerLocator.jsx';
import usePageTitle from '../../hooks/usePageTitle.js';

export default function PartnersPage() {
  usePageTitle('Find Authorized Channel Partners | StartupGrowth');

  return (
    <>
      <PageHeader
        title="Find Authorized Channel Partners"
        description="Search the channel partner directory by state or district, filter by partner category and use the interactive map."
      />

      <DashboardNotice>
        <strong>Channel partner records from the database.</strong> Only active
        and verified partner rows are shown. Records named &ldquo;Sample&rdquo;
        or marked as sample listings are fictional preview data. They are not
        real authorized channel partners and must not be used for real
        applications.
      </DashboardNotice>

      <PartnerLocator />
    </>
  );
}
