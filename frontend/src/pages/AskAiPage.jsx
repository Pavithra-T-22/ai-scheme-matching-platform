import { Link } from 'react-router-dom';
import { ArrowRight, BookOpenText, Bot, Info, ShieldCheck } from 'lucide-react';
import AIChatPanel from '../components/ai/AIChatPanel.jsx';
import AiStatusContent from '../components/ai/AiStatusContent.jsx';
import PageHero from '../components/common/PageHero.jsx';
import DashboardNotice from '../components/dashboard/DashboardNotice.jsx';
import DashboardPanel from '../components/dashboard/DashboardPanel.jsx';
import useAiHealth from '../hooks/useAiHealth.js';
import usePageTitle from '../hooks/usePageTitle.js';

export default function AskAiPage() {
  usePageTitle('AI Scheme Assistant | StartupGrowth');
  const { health, loading, error, reload } = useAiHealth();

  const badge = loading
    ? 'Checking service'
    : health?.status === 'ready'
      ? 'Ready · sources shown'
      : 'Official documents only';

  return (
    <>
      <PageHero
        eyebrow="AI scheme assistant"
        title="AI Scheme Assistant"
        description="Ask about scheme eligibility, required documents, loan amounts and repayment terms. Answers use uploaded official scheme documents only and show their sources. StartupGrowth does not accept or process government loan applications."
      />

      <section className="public-section" aria-label="AI Scheme Assistant">
        <div className="container">
          <DashboardNotice>
            <strong>Official documents only.</strong> The assistant answers
            only from verified official scheme PDFs uploaded by an
            administrator. Fictional sample scheme records are not used as AI
            knowledge. StartupGrowth gives scheme information only and does not
            accept or process government loan applications.
          </DashboardNotice>

          <div className="ai-page-grid">
            <section
              className="dash-panel ai-page-chat"
              aria-labelledby="ai-page-chat-title"
            >
              <div className="dash-panel__header">
                <div>
                  <h2 className="dash-panel__title" id="ai-page-chat-title">
                    Chat with StartupGrowth AI
                  </h2>
                  <p className="dash-panel__desc">
                    Session chat · answers in English, Tamil and Hindi · sources
                    shown for each answer.
                  </p>
                </div>
                <span className="dash-soft-tag">{badge}</span>
              </div>
              <div className="dash-panel__body">
                <AIChatPanel />
              </div>
            </section>

            <div className="dash-stack">
              <DashboardPanel title="How answers are built">
                <ul className="bd-check-list">
                  <li>
                    <ShieldCheck size={16} aria-hidden="true" />
                    <span>
                      An administrator uploads verified official scheme PDFs.
                      Sample, demo or fictional records are rejected at upload.
                    </span>
                  </li>
                  <li>
                    <BookOpenText size={16} aria-hidden="true" />
                    <span>
                      The PDF text is cleaned, split into chunks and stored with
                      embeddings in ChromaDB.
                    </span>
                  </li>
                  <li>
                    <Bot size={16} aria-hidden="true" />
                    <span>
                      For each question, the backend retrieves matching chunks
                      and sends only those excerpts to Gemini.
                    </span>
                  </li>
                  <li>
                    <Info size={16} aria-hidden="true" />
                    <span>
                      If the excerpts do not cover the question, the assistant
                      says the information cannot be verified. It does not guess
                      eligibility, interest rates, loan amounts or documents.
                    </span>
                  </li>
                </ul>
              </DashboardPanel>

              <DashboardPanel title="Current status">
                <AiStatusContent
                  health={health}
                  loading={loading}
                  error={error}
                  onRetry={reload}
                />
                <p className="bd-panel-text ai-page-status">
                  <Info size={15} aria-hidden="true" />
                  Always confirm final scheme terms on the official government
                  portal or with an authorized channel partner.
                </p>
              </DashboardPanel>

              <DashboardPanel title="Other StartupGrowth tools">
                <div className="ai-page-links">
                  <Link to="/schemes" className="bd-text-link">
                    Browse government schemes
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                  <Link to="/emi-calculator" className="bd-text-link">
                    Open the EMI calculator
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                  <Link to="/partners" className="bd-text-link">
                    Find channel partners
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                </div>
              </DashboardPanel>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
