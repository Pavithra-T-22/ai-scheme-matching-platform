import { useEffect, useRef } from 'react';
import { MessageCircle, Sparkles, X } from 'lucide-react';
import AIChatPanel from './AIChatPanel.jsx';
import { useAppPreferences } from '../../context/AppPreferencesContext.jsx';

export default function AIChatWidget() {
  const { chatOpen, openChat, closeChat } = useAppPreferences();
  const buttonRef = useRef(null);

  useEffect(() => {
    if (!chatOpen) {
      return undefined;
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        closeChat();
        buttonRef.current?.focus();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [chatOpen, closeChat]);

  function handleClose() {
    closeChat();
    buttonRef.current?.focus();
  }

  return (
    <div className="ai-chat-widget">
      {chatOpen ? (
        <section
          id="sg-ai-chat-panel"
          className="ai-chat"
          role="dialog"
          aria-label="StartupGrowth AI assistant"
        >
          <header className="ai-chat__head">
            <div className="ai-chat__title">
              <span className="ai-chat__avatar" aria-hidden="true">
                <Sparkles size={18} />
              </span>
              <div>
                <strong>StartupGrowth AI</strong>
                <span>Official documents only · session history</span>
              </div>
            </div>
            <button
              type="button"
              className="ai-chat__close"
              aria-label="Close StartupGrowth AI chat"
              onClick={handleClose}
            >
              <X size={19} aria-hidden="true" />
            </button>
          </header>

          <AIChatPanel className="ai-panel--widget" autoFocus />
        </section>
      ) : null}

      <button
        ref={buttonRef}
        type="button"
        className="ai-chat__fab"
        aria-expanded={chatOpen}
        aria-controls="sg-ai-chat-panel"
        onClick={() => (chatOpen ? handleClose() : openChat())}
      >
        {chatOpen ? (
          <X size={20} aria-hidden="true" />
        ) : (
          <MessageCircle size={21} aria-hidden="true" />
        )}
        <span>{chatOpen ? 'Close chat' : 'Ask StartupGrowth AI'}</span>
      </button>
    </div>
  );
}
