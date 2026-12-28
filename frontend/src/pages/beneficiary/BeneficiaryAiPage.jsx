import { Link } from 'react-router-dom';
import { ArrowRight, BookOpenText, Bot, Info, ShieldCheck } from 'lucide-react';
import AIChatPanel from '../../components/ai/AIChatPanel.jsx';
import AiStatusContent from '../../components/ai/AiStatusContent.jsx';
import DashboardNotice from '../../components/dashboard/DashboardNotice.jsx';
import DashboardPanel from '../../components/dashboard/DashboardPanel.jsx';
import PageHeader from '../../components/dashboard/PageHeader.jsx';
import useAiHealth from '../../hooks/useAiHealth.js';
import usePageTitle from '../../hooks/usePageTitle.js';

export default function BeneficiaryAiPage() {
  usePageTitle('AI Scheme Assistant | StartupGrowth');
  const { health, loading, error, reload } = useAiHealth();

  const badge = loading
    ? 'Checking service'
    : health?.status === 'ready'
      ? 'Ready · sources shown'
      : 'Official documents only';

  return (
    <>
      <PageHeader
        title="AI Scheme Assistant"
        description="Ask StartupGrowth AI about scheme eligibility, required documents, loan amounts and repayment terms. Answers use uploaded official scheme documents only and show their sources. Your chat history stays in this session."
      />

      <DashboardNotice>
        <strong>Official documents only.</strong> Answers come only from
        verified official scheme PDFs uploaded to the knowledge base. Sample
        scheme records are not AI knowledge. StartupGrowth does not accept or
        process government loan applications.
      </DashboardNotice>

      <div className="ai-page-grid">
        <section
          className="dash-panel ai-page-chat"
          aria-labelledby="beneficiary-ai-chat-title"
        >
          <div className="dash-panel__header">
            <div>
              <h2 className="dash-panel__title" id="beneficiary-ai-chat-title">
                Chat with StartupGrowth AI
              </h2>
              <p className="dash-panel__desc">
                Session history · answers in English, Tamil and Hindi · sources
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
                  Only verified official scheme PDFs uploaded by an
                  administrator enter the knowledge base.
                </span>
              </li>
              <li>
                <BookOpenText size={16} aria-hidden="true" />
                <span>
                  ChromaDB retrieves relevant document chunks for your question.
                </span>
              </li>
              <li>
                <Bot size={16} aria-hidden="true" />
                <span>
                  Gemini generates the answer from those excerpts only and the
                  source names, pages and official links are shown.
                </span>
              </li>
              <li>
                <Info size={16} aria-hidden="true" />
                <span>
                  If the documents do not contain the answer, the assistant
                  says the information cannot be verified.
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
              For an answer about a real scheme, always check the official
              government source.
            </p>
          </DashboardPanel>

          <DashboardPanel title="Related sections">
            <div className="ai-page-links">
              <Link to="/beneficiary/recommended" className="bd-text-link">
                Recommended Schemes
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
              <Link to="/beneficiary/eligibility" className="bd-text-link">
                Eligibility Checker
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
              <Link to="/beneficiary/repayment" className="bd-text-link">
                Repayment Calculator
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
          </DashboardPanel>
        </div>
      </div>
    </>
  );
}
