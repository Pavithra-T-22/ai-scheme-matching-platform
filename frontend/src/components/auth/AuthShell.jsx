import { Link } from 'react-router-dom';
import { ArrowLeft, Check, Info } from 'lucide-react';
import Logo from '../brand/Logo.jsx';

const points = [
  {
    title: 'Discover schemes that fit',
    text: 'Review options based on your enterprise, income and funding need.',
  },
  {
    title: 'Understand before you apply',
    text: 'Read eligibility requirements in plain language.',
  },
  {
    title: 'Plan with confidence',
    text: 'Compare options and estimate repayments with clear assumptions.',
  },
];

export default function AuthShell({ eyebrow, title, subtitle, children }) {
  const year = new Date().getFullYear();

  return (
    <div className="auth-page">
      <aside className="auth-aside" aria-label="About StartupGrowth">
        <div className="auth-aside__top">
          <Logo variant="light" />
        </div>

        <div className="auth-aside__body">
          <span className="eyebrow">Empowering Entrepreneurs</span>
          <h2>A clearer route to the right support.</h2>
          <p>
            StartupGrowth helps eligible entrepreneurs understand government
            scheme information, compare options and plan the next step.
          </p>

          <ul className="auth-points">
            {points.map((point) => (
              <li className="auth-point" key={point.title}>
                <span className="auth-point__icon" aria-hidden="true">
                  <Check size={14} strokeWidth={2.6} />
                </span>
                <div>
                  <strong>{point.title}</strong>
                  <p>{point.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="auth-aside__note">
          <Info size={15} aria-hidden="true" />
          <span>
            Independent guidance platform. Not an official government portal.
          </span>
        </p>
      </aside>

      <div className="auth-main">
        <div className="auth-main__bar">
          <Link to="/" className="back-link">
            <ArrowLeft size={16} aria-hidden="true" />
            Back to home
          </Link>
        </div>

        <main
          className="auth-main__body"
          id="main-content"
          tabIndex={-1}
          aria-labelledby="auth-title"
        >
          <div className="auth-card">
            <div className="auth-card__mobile-logo">
              <Logo />
            </div>

            <span className="auth-card__eyebrow">{eyebrow}</span>
            <h1 id="auth-title">{title}</h1>
            <p className="auth-card__subtitle">{subtitle}</p>

            {children}
          </div>
        </main>

        <p className="auth-main__footer">
          © {year} StartupGrowth · Independent information platform
        </p>
      </div>
    </div>
  );
}
