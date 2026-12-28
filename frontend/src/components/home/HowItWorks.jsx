import { FileCheck2, Handshake, Info, Scale, SearchCheck, UserRound } from 'lucide-react';
import SectionHeading from '../common/SectionHeading.jsx';

const steps = [
  {
    number: '01',
    title: 'Create your profile',
    description:
      'Share your enterprise or study goal, location, beneficiary category, income and funding need.',
    icon: UserRound,
  },
  {
    number: '02',
    title: 'Get matched with reasons',
    description:
      'Rule-based checks and verified document search will explain which schemes may fit and why.',
    icon: SearchCheck,
  },
  {
    number: '03',
    title: 'Compare and plan',
    description:
      'Review eligibility conditions, estimate EMIs with clear assumptions and compare options side by side.',
    icon: Scale,
  },
  {
    number: '04',
    title: 'Get assistance and connect',
    description:
      'View your matched scheme, find an authorized channel partner and learn how to approach them.',
    icon: Handshake,
  },
];

export default function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="workflow-section"
      aria-labelledby="how-it-works-title"
    >
      <div className="container">
        <SectionHeading
          id="how-it-works-title"
          eyebrow="How it works"
          title="Four clear steps. A simpler funding journey."
          description="StartupGrowth guides you from your first question to the right support. The interface is ready to preview, while backend integrations are built in later stages."
          align="center"
          tone="dark"
        />

        <ol className="workflow-grid">
          {steps.map((step) => {
            const Icon = step.icon;

            return (
              <li key={step.number}>
                <article className="workflow-card">
                  <div className="workflow-card__top">
                    <span className="workflow-card__icon" aria-hidden="true">
                      <Icon size={22} strokeWidth={1.9} />
                    </span>
                    <span className="workflow-card__number" aria-hidden="true">
                      {step.number}
                    </span>
                  </div>
                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                </article>
              </li>
            );
          })}
        </ol>

        <div className="workflow-note">
          <Info size={18} aria-hidden="true" />
          <p>
            <strong>Status note.</strong> Scheme search, channel partners and
            accounts use Supabase, with sample records clearly labelled. The AI
            Scheme Assistant uses uploaded official scheme documents only.
            Admin pages remain local previews.
          </p>
        </div>
      </div>
    </section>
  );
}
