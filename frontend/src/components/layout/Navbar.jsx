import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Accessibility,
  Globe2,
  Info,
  Menu,
  Moon,
  Search,
  Sparkles,
  Sun,
  Volume2,
  X,
} from 'lucide-react';
import Logo from '../brand/Logo.jsx';
import { NAV_ITEMS } from '../../data/navigation.js';
import { LANGUAGES, translateNavLabel } from '../../data/translations.js';
import { useAppPreferences } from '../../context/AppPreferencesContext.jsx';

const VOICE_GUIDE_TEXT =
  'Welcome to StartupGrowth, an independent platform that helps entrepreneurs discover government scheme information. Use the main menu to explore schemes, estimate a loan EMI, find a channel partner, get scheme assistance or open the AI Scheme Assistant. Scheme listings marked sample are fictional until verified. The AI Scheme Assistant answers only from uploaded official scheme documents.';

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [voiceActive, setVoiceActive] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState('');
  const toggleRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();
  const {
    theme,
    toggleTheme,
    language,
    setLanguage,
    textSize,
    toggleTextSize,
    openChat,
  } = useAppPreferences();

  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname, location.hash, location.key]);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setIsOpen(false);
        toggleRef.current?.focus();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  useEffect(
    () => () => {
      try {
        window.speechSynthesis?.cancel();
      } catch {
        // The browser may block speech synthesis. Nothing else is needed.
      }
    },
    [],
  );

  function handleSearchSubmit(event) {
    event.preventDefault();
    const query = searchTerm.trim();
    navigate(query ? `/schemes?q=${encodeURIComponent(query)}` : '/schemes');
    setIsOpen(false);
  }

  function handleVoiceGuide() {
    let synth;
    try {
      synth = window.speechSynthesis;
    } catch {
      synth = null;
    }

    if (!synth || typeof window.SpeechSynthesisUtterance === 'undefined') {
      setVoiceStatus('Voice guide is not available in this browser.');
      return;
    }

    if (voiceActive) {
      synth.cancel();
      setVoiceActive(false);
      setVoiceStatus('Voice guide stopped.');
      return;
    }

    const languageMeta =
      LANGUAGES.find((item) => item.code === language) ?? LANGUAGES[0];

    try {
      synth.cancel();
      const utterance = new window.SpeechSynthesisUtterance(VOICE_GUIDE_TEXT);
      utterance.lang = languageMeta.speechLang;
      utterance.rate = 0.95;
      utterance.onend = () => {
        setVoiceActive(false);
        setVoiceStatus('Voice guide finished.');
      };
      utterance.onerror = () => {
        setVoiceActive(false);
        setVoiceStatus('Voice guide could not start in this browser.');
      };
      synth.speak(utterance);
      setVoiceActive(true);
      setVoiceStatus('Voice guide started.');
    } catch {
      setVoiceActive(false);
      setVoiceStatus('Voice guide could not start in this browser.');
    }
  }

  function handleAskAi() {
    setIsOpen(false);
    openChat();
  }

  function isActivePath(to) {
    if (to === '/') {
      return location.pathname === '/';
    }

    return location.pathname === to;
  }

  function navLabel(item) {
    return translateNavLabel(item.key, language);
  }

  return (
    <header className="site-header">
      <div className="topbar">
        <div className="container topbar__inner">
          <p className="topbar__brandline">
            <strong>StartupGrowth</strong>
            <span className="topbar__tagline">
              Empowering Entrepreneurs Through Opportunities.
            </span>
          </p>

          <div className="topbar__utils">
            <Link to="/#about" className="topbar__btn">
              <Info size={14} aria-hidden="true" />
              <span>Project info</span>
            </Link>
            <button
              type="button"
              className="topbar__btn"
              aria-pressed={textSize === 'large'}
              onClick={toggleTextSize}
              title="Switch between standard and larger text"
            >
              <Accessibility size={15} aria-hidden="true" />
              <span>{textSize === 'large' ? 'Standard text' : 'Accessibility'}</span>
            </button>
            <button type="button" className="topbar__btn" onClick={handleAskAi}>
              <Sparkles size={15} aria-hidden="true" />
              <span>Ask AI</span>
            </button>
            <button
              type="button"
              className={`topbar__btn${voiceActive ? ' is-active' : ''}`}
              aria-pressed={voiceActive}
              onClick={handleVoiceGuide}
            >
              <Volume2 size={15} aria-hidden="true" />
              <span>{voiceActive ? 'Stop voice guide' : 'Voice Guide'}</span>
            </button>
          </div>
          <span className="sr-only" role="status" aria-live="polite">
            {voiceStatus}
          </span>
        </div>
      </div>

      <div className="site-header__main">
        <div className="container navbar">
          <Link to="/" className="navbar__brand" aria-label="StartupGrowth home">
            <Logo />
          </Link>

          <form
            className="header-search header-search--desktop"
            role="search"
            onSubmit={handleSearchSubmit}
          >
            <label className="sr-only" htmlFor="header-scheme-search">
              Search schemes
            </label>
            <Search size={17} aria-hidden="true" />
            <input
              id="header-scheme-search"
              type="search"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search schemes..."
            />
            <button type="submit">Search</button>
          </form>

          <div className="navbar__actions">
            <label className="lang-select">
              <span className="sr-only">Select language</span>
              <Globe2 size={16} aria-hidden="true" />
              <select
                value={language}
                onChange={(event) => setLanguage(event.target.value)}
                aria-label="Select language"
              >
                {LANGUAGES.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              className="icon-toggle"
              onClick={toggleTheme}
              aria-label={
                theme === 'dark'
                  ? 'Switch to light mode'
                  : 'Switch to dark mode'
              }
              aria-pressed={theme === 'dark'}
              title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            >
              {theme === 'dark' ? (
                <Sun size={18} aria-hidden="true" />
              ) : (
                <Moon size={18} aria-hidden="true" />
              )}
            </button>

            <Link to="/login" className="btn btn--text btn--sm header-login">
              {translateNavLabel('login', language)}
            </Link>
            <Link
              to="/register"
              className="btn btn--primary btn--sm header-register"
            >
              {translateNavLabel('createAccount', language)}
            </Link>

            <button
              ref={toggleRef}
              type="button"
              className="navbar__toggle"
              aria-expanded={isOpen}
              aria-controls="mobile-menu"
              aria-label={
                isOpen ? 'Close navigation menu' : 'Open navigation menu'
              }
              onClick={() => setIsOpen((current) => !current)}
            >
              {isOpen ? (
                <X size={24} aria-hidden="true" />
              ) : (
                <Menu size={24} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>

      <nav className="main-nav" aria-label="Main navigation">
        <div className="container main-nav__inner">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.key}
              to={item.to}
              className={`main-nav__link${
                isActivePath(item.to) ? ' is-active' : ''
              }`}
              aria-current={isActivePath(item.to) ? 'page' : undefined}
            >
              {navLabel(item)}
            </Link>
          ))}
        </div>
      </nav>

      {isOpen ? (
        <nav
          id="mobile-menu"
          className="mobile-menu"
          aria-label="Mobile navigation"
        >
          <form
            className="header-search header-search--mobile"
            role="search"
            onSubmit={handleSearchSubmit}
          >
            <label className="sr-only" htmlFor="mobile-scheme-search">
              Search schemes
            </label>
            <Search size={17} aria-hidden="true" />
            <input
              id="mobile-scheme-search"
              type="search"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search schemes..."
            />
            <button type="submit">Search</button>
          </form>

          <div className="mobile-menu__links">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.key}
                to={item.to}
                className={`mobile-menu__link${
                  isActivePath(item.to) ? ' is-active' : ''
                }`}
                aria-current={isActivePath(item.to) ? 'page' : undefined}
                onClick={() => setIsOpen(false)}
              >
                {navLabel(item)}
              </Link>
            ))}
          </div>

          <div className="mobile-menu__prefs">
            <label className="lang-select lang-select--mobile">
              <Globe2 size={16} aria-hidden="true" />
              <select
                value={language}
                onChange={(event) => setLanguage(event.target.value)}
                aria-label="Select language"
              >
                {LANGUAGES.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="mobile-menu__actions">
            <Link
              to="/login"
              className="btn btn--outline"
              onClick={() => setIsOpen(false)}
            >
              {translateNavLabel('login', language)}
            </Link>
            <Link
              to="/register"
              className="btn btn--primary"
              onClick={() => setIsOpen(false)}
            >
              {translateNavLabel('createAccount', language)}
            </Link>
          </div>
        </nav>
      ) : null}
    </header>
  );
}
