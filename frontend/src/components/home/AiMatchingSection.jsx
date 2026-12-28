import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpenText,
  Braces,
  Info,
  MessagesSquare,
  SearchCheck,
  UserRound,
} from 'lucide-react';
import SectionHeading from '../common/SectionHeading.jsx';
import { useAppPreferences } from '../../context/AppPreferencesContext.jsx';

const flow = [
  {
    icon: UserRound,
    title: '1. Build your profile',
    text: 'State, district, beneficiary category, annual family income, purpose and requested assistance.',
  },
  {
    icon: Braces,
    title: '2. Rule-based eligibility checks',
    text: 'Numerical conditions such as income limits and loan ranges are checked with clear rules.',
  },
  {
    icon: BookOpenText,
    title: '3. Search verified documents',
    text: 'ChromaDB retrieves passages from verified official scheme documents using Gemini embeddings.',
  },
  {
    icon: SearchCheck,
    title: '4. Explain the match',
    text: 'Gemini turns retrieved passages into a plain-language answer with conditions, sources and next steps.',
  },
];

export default function AiMatchingSection() {
  const { openChat } = useAppPreferences();

  return (
    <section
      id="ai-matching"
      className="ai-matching-section"
      aria-labelledby="ai-matching-title"
    >
      <div className="container ai-matching-grid">
        <div className="ai-matching-copy">
          <SectionHeading
            id="ai-matching-title"
            eyebrow="AI scheme matching"
            title="A matching assistant that explains its answers."
            description="StartupGrowth will combine rule-based eligibility checks with retrieval from verified scheme documents. Each result will show why a scheme matches, which conditions you meet, what is missing and which official document supports the answer."
          />

          <ul className="ai-matching-points">
            <li>
              <span aria-hidden="true">•</span>
              Potentially eligible schemes, ranked for your profile.
            </li>
            <li>
              <span aria-hidden="true">•</span>
              Plain-language reasons and eligibility conditions.
            </li>
            <li>
              <span aria-hidden="true">•</span>
              Missing information and official document references.
            </li>
            <li>
              <span aria-hidden="true">•</span>
              Recommended next steps and channel partner guidance.
            </li>
          </ul>

          <div className="ai-matching-actions">
            <Link
              to="/beneficiary/recommended"
              className="btn btn--primary btn--sm"
            >
              Try the demo matcher
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <button
              type="button"
              className="btn btn--outline btn--sm"
              onClick={openChat}
            >
              <MessagesSquare size={16} aria-hidden="true" />
              Ask StartupGrowth AI
            </button>
          </div>
        </div>

        <div className="ai-flow-card">
          <div className="ai-flow-card__head">
            <span className="ai-flow-card__icon" aria-hidden="true">
              <MessagesSquare size={21} />
            </span>
            <div>
              <span className="ai-flow-card__kicker">AI scheme matching</span>
              <h3>How a match will be explained</h3>
            </div>
                          <span className="dash-soft-tag">RAG assistant</span>
          </div>

          <ol className="ai-flow-list">
            {flow.map((step) => {
              const Icon = step.icon;

              return (
                <li key={step.title}>
                  <span className="ai-flow-list__icon" aria-hidden="true">
                    <Icon size={18} />
                  </span>
                  <div>
                    <strong>{step.title}</strong>
                    <p>{step.text}</p>
                  </div>
                </li>
              );
            })}
          </ol>

          <p className="ai-flow-card__note">
            <Info size={15} aria-hidden="true" />
            <span>
              <strong>Official documents only.</strong> The AI Scheme Assistant
              uses the Flask RAG backend, ChromaDB and Gemini on uploaded
              official scheme PDFs. It says when information cannot be
              verified. Sample scheme records are not AI knowledge.
            </span>
          </p>
        </div>
      </div>
    </section>
  );
}
