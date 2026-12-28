function getStatusView(health, loading, error) {
  if (loading) {
    return {
      tone: 'pending',
      title: 'Checking the AI service...',
      message: 'Reading the backend health endpoint.',
    };
  }

  if (error) {
    return {
      tone: 'error',
      title: 'AI backend not reachable',
      message: error,
    };
  }

  if (!health) {
    return {
      tone: 'error',
      title: 'AI service status unavailable',
      message: 'The backend did not return a status. Try again.',
    };
  }

  if (health.status === 'ready') {
    return {
      tone: 'ready',
      title: 'AI service ready',
      message: `Gemini is configured. ${health.documents_indexed} official document(s) and ${health.chunks_indexed} indexed chunk(s) are available for answers.`,
    };
  }

  if (health.status === 'needs_documents') {
    return {
      tone: 'pending',
      title: 'Official documents needed',
      message:
        'Gemini is configured, but no official scheme documents are indexed yet. The assistant will say it cannot verify answers until an administrator uploads verified PDFs.',
    };
  }

  return {
    tone: 'pending',
    title: 'Gemini API key needed',
    message:
      'The Flask backend is running, but GEMINI_API_KEY is not configured. Documents cannot be indexed and answers cannot be generated yet.',
  };
}

export default function AiStatusContent({ health, loading, error, onRetry }) {
  const view = getStatusView(health, loading, error);

  return (
    <div className="ai-status">
      <p className="ai-status__line">
        <span
          className={`ai-status-dot ai-status-dot--${view.tone}`}
          aria-hidden="true"
        />
        <strong>{view.title}</strong>
      </p>
      <p className="bd-panel-text">{view.message}</p>
      {health ? (
        <dl className="ai-status__facts">
          <div>
            <dt>Chat model</dt>
            <dd>{health.chat_model}</dd>
          </div>
          <div>
            <dt>Embedding model</dt>
            <dd>{health.embedding_model}</dd>
          </div>
          <div>
            <dt>Languages</dt>
            <dd>English, Tamil, Hindi</dd>
          </div>
        </dl>
      ) : null}
      {onRetry ? (
        <button
          type="button"
          className="dash-btn dash-btn--outline dash-btn--sm"
          onClick={onRetry}
        >
          Check status again
        </button>
      ) : null}
    </div>
  );
}
