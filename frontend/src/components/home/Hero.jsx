import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  Layers,
  MessagesSquare,
  Scale,
  SearchCheck,
  ShieldCheck,
  Sparkles,
  UserRound,
} from 'lucide-react';
import { useAppPreferences } from '../../context/AppPreferencesContext.jsx';

const journeySteps = [
  {
    icon: UserRound,
    title: 'Share your profile',
    description: 'Tell us about your enterprise, income and funding need.',
  },
  {
    icon: SearchCheck,
    title: 'Review matched schemes',
    description: 'See options with reasons, conditions and source notes.',
  },
  {
    icon: Scale,
    title: 'Compare and connect',
    description: 'Plan repayments and find an authorized channel partner.',
  },
];

export default function Hero() {
  const { openChat } = useAppPreferences();

  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="container hero__inner">
        <div className="hero__content">
          <span className="hero__badge">
            <Sparkles size={14} aria-hidden="true" />
            AI-driven government scheme guidance
          </span>

          <h1 id="hero-title">
            Find the Right Government Scheme.{' '}
            <span>Build Your Future.</span>
          </h1>

          <p className="hero__lead">
            Discover government financial assistance schemes, understand your
            eligibility, compare loan options, and connect with authorized
            channel partners through one intelligent platform.
          </p>

          <div className="hero__actions">
            <Link to="/schemes" className="btn btn--teal btn--lg">
              Find Schemes For You
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <button
              type="button"
              className="btn btn--ghost btn--lg"
              onClick={openChat}
            >
              <MessagesSquare size={18} aria-hidden="true" />
              Ask StartupGrowth AI
            </button>
          </div>

          <ul className="hero__assurances" aria-label="What to expect">
            <li>
              <CheckCircle2 size={17} aria-hidden="true" />
              Plain-language scheme guidance
            </li>
            <li>
              <CheckCircle2 size={17} aria-hidden="true" />
              Verified-source information only
            </li>
            <li>
              <CheckCircle2 size={17} aria-hidden="true" />
              Works on mobile, tablet and desktop
            </li>
          </ul>
        </div>

        <div className="hero__visual">
          <div className="journey-card">
            <div className="journey-card__top">
              <div>
                <span className="journey-card__kicker">Your funding journey</span>
                <h2>From profile to the right support</h2>
              </div>
              <span className="journey-card__tag">Preview</span>
            </div>

            <ol className="journey-list">
              {journeySteps.map((step, index) => {
                const Icon = step.icon;

                return (
                  <li className="journey-step" key={step.title}>
                    <span className="journey-step__icon" aria-hidden="true">
                      <Icon size={20} strokeWidth={1.9} />
                    </span>
                    <div className="journey-step__body">
                      <span className="journey-step__number">
                        Step {index + 1}
                      </span>
                      <h3>{step.title}</h3>
                      <p>{step.description}</p>
                    </div>
                  </li>
                );
              })}
            </ol>

            <div className="journey-card__footer">
              <ShieldCheck size={17} aria-hidden="true" />
              <span>Built for answers from verified scheme documents</span>
            </div>
          </div>

          <div className="float-card float-card--categories" aria-hidden="true">
            <span className="float-card__icon">
              <Layers size={18} />
            </span>
            <div>
              <span>Start with</span>
              <strong>3 scheme categories</strong>
            </div>
          </div>

          <div className="float-card float-card--source" aria-hidden="true">
            <span className="float-card__icon float-card__icon--navy">
              <FileCheck2 size={18} />
            </span>
            <div>
              <span>Built on</span>
              <strong>Verified sources</strong>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
