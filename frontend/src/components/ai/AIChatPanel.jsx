import { useEffect, useId, useRef, useState } from 'react';
import { ExternalLink, FileText, SendHorizontal, ShieldCheck } from 'lucide-react';
import {
  getChatCopy,
  getSuggestedQuestions,
} from '../../data/aiDemo.js';
import { LANGUAGES } from '../../data/translations.js';
import { useAppPreferences } from '../../context/AppPreferencesContext.jsx';

function sourceHost(url) {
  try {
    return new URL(url).hostname;
  } catch {
    return 'Official source';
  }
}

export default function AIChatPanel({ className = '', autoFocus = false }) {
  const {
    messages,
    sendChatMessage,
    isSending,
    language,
    setLanguage,
  } = useAppPreferences();
  const [draft, setDraft] = useState('');
  const listRef = useRef(null);
  const inputRef = useRef(null);
  const inputId = `ai-chat-input-${useId().replace(/:/g, '')}`;
  const languageId = `ai-chat-language-${useId().replace(/:/g, '')}`;
  const copy = getChatCopy(language);
  const suggestions = getSuggestedQuestions(language);

  useEffect(() => {
    const list = listRef.current;

    if (list) {
      list.scrollTop = list.scrollHeight;
    }
  }, [messages, isSending]);

  useEffect(() => {
    if (autoFocus) {
      inputRef.current?.focus();
    }
  }, [autoFocus]);

  function handleSubmit(event) {
    event.preventDefault();
    const text = draft.trim();

    if (!text || isSending) {
      return;
    }

    sendChatMessage(text);
    setDraft('');
  }

  return (
    <div className={`ai-panel ${className}`.trim()}>
      <div
        ref={listRef}
        className="ai-panel__messages"
        role="log"
        aria-live="polite"
        aria-busy={isSending}
        aria-label="Chat history"
      >
        {messages.map((message) => (
          <div
            key={message.id}
            className={`ai-msg ai-msg--${message.role}${
              message.error ? ' ai-msg--error' : ''
            }`}
          >
            <span className="ai-msg__author">
              {message.role === 'user' ? 'You' : 'StartupGrowth AI'}
            </span>
            <div className="ai-msg__bubble">{message.text}</div>

            {message.sources?.length > 0 ? (
              <div className="ai-sources">
                <span className="ai-sources__label">
                  <FileText size={13} aria-hidden="true" />
                  {copy.sourcesLabel}
                </span>
                <ul className="ai-sources__list">
                  {message.sources.map((source, index) => (
                    <li
                      key={source.document_id || `${message.id}-source-${index}`}
                      className="ai-source"
                    >
                      <span className="ai-source__num">[{index + 1}]</span>
                      <div className="ai-source__body">
                        <strong>{source.document_name}</strong>
                        <span className="ai-source__meta">
                          {[
                            source.scheme_name,
                            source.pages?.length
                              ? `${copy.pagesLabel} ${source.pages.join(', ')}`
                              : null,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </span>
                        {source.official_source_url ? (
                          <a
                            className="ai-source__link"
                            href={source.official_source_url}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {sourceHost(source.official_source_url)}
                            <ExternalLink size={12} aria-hidden="true" />
                          </a>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {message.id !== 'welcome' &&
            !message.error &&
            message.grounded === true ? (
              <span className="ai-msg__tag ai-msg__tag--grounded">
                {copy.groundedTag}
              </span>
            ) : null}
            {message.id !== 'welcome' &&
            !message.error &&
            message.grounded === false ? (
              <span className="ai-msg__tag ai-msg__tag--unverified">
                {copy.unverifiedTag}
              </span>
            ) : null}
            {message.error ? (
              <span className="ai-msg__tag ai-msg__tag--error">
                {copy.errorTag}
              </span>
            ) : null}
          </div>
        ))}

        {isSending ? (
          <div
            className="ai-msg ai-msg--assistant ai-msg--loading"
            role="status"
          >
            <span className="ai-msg__author">StartupGrowth AI</span>
            <div className="ai-msg__bubble">
              <span className="ai-spinner" aria-hidden="true" />
              {copy.loading}
            </div>
          </div>
        ) : null}
      </div>

      <div className="ai-panel__toolbar">
        <label className="ai-lang" htmlFor={languageId}>
          <span>{copy.answerLanguage}</span>
          <select
            id={languageId}
            className="ai-lang-select"
            value={language}
            onChange={(event) => setLanguage(event.target.value)}
          >
            {LANGUAGES.map((item) => (
              <option key={item.code} value={item.code}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <span className="ai-panel__grounding">
          <ShieldCheck size={13} aria-hidden="true" />
          {copy.officialOnly}
        </span>
      </div>

      <div className="ai-panel__suggestions" aria-label="Suggested questions">
        {suggestions.map((question) => (
          <button
            key={question}
            type="button"
            className="ai-suggestion"
            onClick={() => sendChatMessage(question)}
            disabled={isSending}
          >
            {question}
          </button>
        ))}
      </div>

      <form className="ai-panel__form" onSubmit={handleSubmit}>
        <label className="sr-only" htmlFor={inputId}>
          Ask StartupGrowth AI
        </label>
        <input
          ref={inputRef}
          id={inputId}
          className="dash-input ai-panel__input"
          type="text"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={copy.placeholder}
          maxLength={1200}
          autoComplete="off"
        />
        <button
          type="submit"
          className="dash-btn dash-btn--primary ai-panel__send"
          disabled={!draft.trim() || isSending}
        >
          <SendHorizontal size={16} aria-hidden="true" />
          <span>{copy.send}</span>
        </button>
      </form>

      <p className="ai-panel__foot">{copy.footer}</p>
    </div>
  );
}
