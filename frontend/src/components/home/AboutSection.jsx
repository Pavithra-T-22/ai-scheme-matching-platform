import {
  Accessibility,
  FileCheck2,
  Languages,
  Layers,
  MessagesSquare,
  Sparkles,
} from 'lucide-react';
import SectionHeading from '../common/SectionHeading.jsx';

const commitments = [
  {
    title: 'Verified sources only',
    description:
      'Scheme details will come from official documents, with no invented information.',
    icon: FileCheck2,
  },
  {
    title: 'Plain-language explanations',
    description:
      'Eligibility rules, repayment terms and next steps are explained in clear words.',
    icon: MessagesSquare,
  },
  {
    title: 'Honest AI',
    description:
      'The assistant will answer from checked sources and show where each answer comes from.',
    icon: Sparkles,
  },
  {
    title: 'Access for every entrepreneur',
    description:
      'Simple navigation, readable text, larger-text support, dark mode, voice guide and layouts for any screen.',
    icon: Accessibility,
  },
];

export default function AboutSection() {
  return (
    <section id="about" className="about-section" aria-labelledby="about-title">
      <div className="container about-grid">
        <div className="about-copy">
          <SectionHeading
            id="about-title"
            eyebrow="About StartupGrowth"
            title="Making public support easier to reach."
          />

          <div className="about-copy__text">
            <p>
              StartupGrowth is an AI-driven government scheme matching platform
              for marginalized entrepreneurs and eligible beneficiaries. It
              helps you find government-supported concessional financial
              assistance and educational loan schemes.
            </p>
            <p>
              The platform brings scheme discovery, eligibility guidance,
              comparison, repayment estimates, channel partner information and
              scheme assistance guidance into one clear journey. The goal is
              simple: make public support easier to understand and easier to
              reach.
            </p>
          </div>

          <div className="stage-card">
            <span className="stage-card__icon" aria-hidden="true">
              <Layers size={19} />
            </span>
            <div>
              <strong>Current stage: Database catalogue and RAG backend</strong>
              <p>
                Accounts and scheme listings use Supabase. The AI Scheme
                Assistant uses a Flask backend with ChromaDB and Gemini on
                uploaded official scheme documents. Real Gemini calls need a
                backend API key, and verified official PDFs still need to be
                uploaded.
              </p>
            </div>
          </div>

          <ul className="about-badges" aria-label="Platform languages">
            <li>
              <Languages size={15} aria-hidden="true" />
              English · தமிழ் · हिंदी
            </li>
            <li>
              <FileCheck2 size={15} aria-hidden="true" />
              Source-first information
            </li>
          </ul>
        </div>

        <div className="commitments-card">
          <div className="commitments-card__head">
            <span className="commitments-card__icon" aria-hidden="true">
              <Sparkles size={21} />
            </span>
            <h3>Built on clear commitments</h3>
          </div>

          <ul className="commitments-list">
            {commitments.map((commitment) => {
              const Icon = commitment.icon;

              return (
                <li className="commitment" key={commitment.title}>
                  <span className="commitment__icon" aria-hidden="true">
                    <Icon size={18} strokeWidth={1.9} />
                  </span>
                  <div>
                    <h4>{commitment.title}</h4>
                    <p>{commitment.description}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
