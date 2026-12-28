import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { getWelcomeMessage } from '../data/aiDemo.js';
import { LANGUAGES } from '../data/translations.js';
import { askAssistant } from '../lib/aiApi.js';

const AppPreferencesContext = createContext(null);

function readStored(key, fallback) {
  try {
    return window.localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

function store(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage can be blocked. The in-memory choice still works.
  }
}

export function AppPreferencesProvider({ children }) {
  const [theme, setTheme] = useState(() =>
    readStored('startupgrowth-theme', 'light') === 'dark' ? 'dark' : 'light',
  );
  const [language, setLanguageState] = useState(() => {
    const stored = readStored('startupgrowth-language', 'en');
    return LANGUAGES.some((item) => item.code === stored) ? stored : 'en';
  });
  const [textSize, setTextSize] = useState(() =>
    readStored('startupgrowth-text-size', 'standard') === 'large'
      ? 'large'
      : 'standard',
  );
  const [chatOpen, setChatOpen] = useState(false);
  const [messages, setMessages] = useState(() => [
    {
      id: 'welcome',
      role: 'assistant',
      text: getWelcomeMessage(language),
      grounded: null,
      sources: [],
    },
  ]);
  const [isSending, setIsSending] = useState(false);
  const sendingRef = useRef(false);
  const messageCounter = useRef(0);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    store('startupgrowth-theme', theme);
  }, [theme]);

  useEffect(() => {
    const meta = LANGUAGES.find((item) => item.code === language) ?? LANGUAGES[0];
    document.documentElement.lang = meta.htmlLang;
    store('startupgrowth-language', language);
  }, [language]);

  useEffect(() => {
    document.documentElement.dataset.textSize = textSize;
    store('startupgrowth-text-size', textSize);
  }, [textSize]);

  useEffect(() => {
    setMessages((current) => {
      if (current.length === 1 && current[0].id === 'welcome') {
        return [{ ...current[0], text: getWelcomeMessage(language) }];
      }
      return current;
    });
  }, [language]);

  const openChat = useCallback(() => {
    setChatOpen(true);
  }, []);

  const closeChat = useCallback(() => setChatOpen(false), []);

  const sendChatMessage = useCallback(
    async (rawText) => {
      const text = rawText.trim();

      if (!text || sendingRef.current) {
        return;
      }

      sendingRef.current = true;
      setIsSending(true);
      messageCounter.current += 1;
      const stamp = `${Date.now()}-${messageCounter.current}`;
      const userMessage = {
        id: `user-${stamp}`,
        role: 'user',
        text,
      };

      setMessages((current) => [...current, userMessage]);

      try {
        const data = await askAssistant(text, language);
        setMessages((current) => [
          ...current,
          {
            id: `assistant-${stamp}`,
            role: 'assistant',
            text: data.answer || 'The assistant returned an empty answer.',
            sources: Array.isArray(data.sources) ? data.sources : [],
            grounded: data.grounded === true,
            language: data.language || language,
          },
        ]);
      } catch (requestError) {
        setMessages((current) => [
          ...current,
          {
            id: `assistant-${stamp}`,
            role: 'assistant',
            text:
              requestError?.message ||
              'The assistant could not answer now. Try again.',
            sources: [],
            grounded: false,
            error: true,
          },
        ]);
      } finally {
        sendingRef.current = false;
        setIsSending(false);
      }
    },
    [language],
  );

  const value = useMemo(
    () => ({
      theme,
      toggleTheme: () => setTheme((current) => (current === 'dark' ? 'light' : 'dark')),
      language,
      setLanguage: setLanguageState,
      textSize,
      toggleTextSize: () =>
        setTextSize((current) => (current === 'large' ? 'standard' : 'large')),
      chatOpen,
      messages,
      isSending,
      openChat,
      closeChat,
      sendChatMessage,
    }),
    [
      theme,
      language,
      textSize,
      chatOpen,
      messages,
      isSending,
      openChat,
      closeChat,
      sendChatMessage,
    ],
  );

  return (
    <AppPreferencesContext.Provider value={value}>
      {children}
    </AppPreferencesContext.Provider>
  );
}

export function useAppPreferences() {
  const context = useContext(AppPreferencesContext);

  if (!context) {
    throw new Error('useAppPreferences must be used inside AppPreferencesProvider.');
  }

  return context;
}
