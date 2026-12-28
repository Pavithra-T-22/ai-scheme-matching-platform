import PageHero from '../components/common/PageHero.jsx';
import DashboardNotice from '../components/dashboard/DashboardNotice.jsx';
import PartnerLocator from '../components/partners/PartnerLocator.jsx';
import usePageTitle from '../hooks/usePageTitle.js';

export default function PartnerLocatorPage() {
  usePageTitle('Channel Partner Locator | StartupGrowth');

  return (
    <>
      <PageHero
        eyebrow="Authorized support near you"
        title="Channel Partner Locator"
        description="Find State Channelizing Agencies (SCAs), Public Sector Banks (PSBs), Regional Rural Banks (RRBs) and NBFC-MFIs that can guide your application. Search by state or district and use the interactive map."
      />

      <section className="public-section" aria-label="Channel partner search">
        <div className="container">
          <DashboardNotice>
            <strong>Channel partner records from the database.</strong> Only
            active and verified partner rows are shown. Records named
            &ldquo;Sample&rdquo; or marked as sample listings are fictional
            preview data. They are not real authorized channel partners.
          </DashboardNotice>

          <PartnerLocator />
        </div>
      </section>
    </>
  );
}
