import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  GraduationCap,
  HandCoins,
  Landmark,
  ShieldCheck,
} from 'lucide-react';
import SectionHeading from '../common/SectionHeading.jsx';

const categories = [
  {
    id: 'micro-finance',
    number: '01',
    title: 'Micro Finance',
    description:
      'Small-scale credit for micro-enterprises, self-employment, and everyday livelihood activities.',
    covers: ['Micro-enterprises', 'Self-employment', 'Livelihood activities'],
    icon: HandCoins,
    tone: 'teal',
  },
  {
    id: 'term-loan',
    number: '02',
    title: 'Term Loan',
    description:
      'Funding repaid over a set period, often used for business assets, expansion, or working capital.',
    covers: ['Business expansion', 'Equipment and assets', 'Working capital'],
    icon: Landmark,
    tone: 'blue',
  },
  {
    id: 'education-loan',
    number: '03',
    title: 'Education Loan',
    description:
      'Loan support for students who want to pursue higher education or build job-ready skills.',
    covers: ['Higher education', 'Skill development', 'Student support'],
    icon: GraduationCap,
    tone: 'sky',
  },
];

export default function SchemeCategories() {
  return (
    <section
      id="scheme-categories"
      className="scheme-section"
      aria-labelledby="scheme-categories-title"
    >
      <div className="container">
        <SectionHeading
          id="scheme-categories-title"
          eyebrow="Scheme categories"
          title="Three categories. One place to start."
          description="Explore schemes by the kind of support you need. Each category brings eligibility, repayment and application guidance into one clear view."
        />

        <div className="category-grid">
          {categories.map((category) => {
            const Icon = category.icon;

            return (
              <article
                className={`category-card category-card--${category.tone}`}
                key={category.id}
              >
                <div className="category-card__top">
                  <span className="category-card__icon" aria-hidden="true">
                    <Icon size={26} strokeWidth={1.8} />
                  </span>
                  <span className="category-card__number" aria-hidden="true">
                    {category.number}
                  </span>
                </div>

                <h3>{category.title}</h3>
                <p>{category.description}</p>

                <div className="category-card__divider" />

                <span className="category-card__label">Category covers</span>
                <ul className="category-card__tags">
                  {category.covers.map((item) => (
                    <li key={item}>
                      <Check size={13} strokeWidth={2.4} aria-hidden="true" />
                      {item}
                    </li>
                  ))}
                </ul>

                <Link
                  to={`/schemes?category=${encodeURIComponent(category.title)}`}
                  className="category-card__link"
                >
                  Explore {category.title}
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </article>
            );
          })}
        </div>

        <div className="category-note">
          <ShieldCheck size={22} aria-hidden="true" />
          <p>
            <strong>Verified scheme data only.</strong> Loan amounts, interest
            rates, eligibility rules and scheme details appear only when
            verified from official sources. Otherwise the page shows
            &ldquo;Information not verified yet.&rdquo; Listings on the schemes
            page are clearly marked demo data for this preview.
          </p>
        </div>
      </div>
    </section>
  );
}
