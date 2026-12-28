import AboutSection from '../components/home/AboutSection.jsx';
import AiMatchingSection from '../components/home/AiMatchingSection.jsx';
import Hero from '../components/home/Hero.jsx';
import HowItWorks from '../components/home/HowItWorks.jsx';
import SchemeCategories from '../components/home/SchemeCategories.jsx';
import TrustBar from '../components/home/TrustBar.jsx';
import TrustVerificationSection from '../components/home/TrustVerificationSection.jsx';
import usePageTitle from '../hooks/usePageTitle.js';

export default function HomePage() {
  usePageTitle(
    'StartupGrowth | Empowering Entrepreneurs Through Opportunities',
  );

  return (
    <>
      <Hero />
      <TrustBar />
      <SchemeCategories />
      <AiMatchingSection />
      <TrustVerificationSection />
      <HowItWorks />
      <AboutSection />
    </>
  );
}
