import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Info, Mail } from 'lucide-react';
import AuthShell from '../components/auth/AuthShell.jsx';
import FormField from '../components/auth/FormField.jsx';
import PasswordField from '../components/auth/PasswordField.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import useCooldown from '../hooks/useCooldown.js';
import usePageTitle from '../hooks/usePageTitle.js';
import {
  focusFirstInvalidField,
  validateEmail,
  validateLogin,
} from '../utils/validation.js';

function getReturnPath(from) {
  const path = from
    ? `${from.pathname ?? ''}${from.search ?? ''}${from.hash ?? ''}`
    : '';

  return path.startsWith('/beneficiary') ? path : '/beneficiary';
}

export default function LoginPage() {
  usePageTitle('Login | StartupGrowth');

  const navigate = useNavigate();
  const location = useLocation();
  const { signIn, requestPasswordReset, session, loading } = useAuth();
  const returnPath = getReturnPath(location.state?.from);

  const [form, setForm] = useState({
    email: '',
    password: '',
    remember: false,
  });
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState(() =>
    location.state?.from
      ? { tone: 'info', text: 'Log in to open your beneficiary workspace.' }
      : null,
  );
  const [submitting, setSubmitting] = useState(false);
  const [forgotMode, setForgotMode] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetError, setResetError] = useState('');
  const [resetNotice, setResetNotice] = useState(null);
  const [resetBusy, setResetBusy] = useState(false);
  const submittingRef = useRef(false);
  const resetBusyRef = useRef(false);
  const { secondsLeft: resetCooldown, startCooldown: startResetCooldown } =
    useCooldown();

  useEffect(() => {
    if (!loading && session) {
      navigate(returnPath, { replace: true });
    }
  }, [loading, session, returnPath, navigate]);

  function updateField(field) {
    return (event) => {
      const value =
        event.target.type === 'checkbox'
          ? event.target.checked
          : event.target.value;

      setForm((current) => ({ ...current, [field]: value }));
      setErrors((current) =>
        current[field] ? { ...current, [field]: undefined } : current,
      );
      setNotice(null);
    };
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (submittingRef.current) {
      return;
    }

    const nextErrors = validateLogin(form);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      setNotice(null);
      focusFirstInvalidField(nextErrors, ['email', 'password']);
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    setNotice(null);

    try {
      const { error } = await signIn({
        email: form.email,
        password: form.password,
        remember: form.remember,
      });

      if (error) {
        setNotice({ tone: 'error', text: error });
        return;
      }

      navigate(returnPath, { replace: true });
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  function openForgotPassword() {
    setForgotMode(true);
    setResetEmail(form.email);
    setResetError('');
    setResetNotice(null);
    setNotice(null);
  }

  async function handleResetSubmit(event) {
    event.preventDefault();

    if (resetBusyRef.current || resetCooldown > 0) {
      return;
    }

    const emailError = validateEmail(resetEmail);
    setResetError(emailError);

    if (emailError) {
      setResetNotice(null);
      document.getElementById('reset-email')?.focus();
      return;
    }

    resetBusyRef.current = true;
    setResetBusy(true);
    setResetNotice(null);

    try {
      const { error, errorKind } = await requestPasswordReset(resetEmail);

      if (error) {
        setResetNotice({ tone: 'error', text: error });

        // Stop fast retry loops after a rate-limit error.
        if (errorKind === 'email_rate_limit' || errorKind === 'rate_limit') {
          startResetCooldown(60);
        }
        return;
      }

      setResetNotice({
        tone: 'info',
        text: 'If an account exists for this email, we sent a password reset link. Open the link in that email to set a new password.',
      });
      // Do not send a second reset email right away.
      startResetCooldown(60);
    } finally {
      resetBusyRef.current = false;
      setResetBusy(false);
    }
  }

  return (
    <AuthShell
      eyebrow="Welcome back"
      title="Login to your StartupGrowth account"
      subtitle="Continue your scheme search, check eligibility and keep your options in one place."
    >
      <div className="preview-banner" role="note">
        <Info size={16} aria-hidden="true" />
        <span>
          <strong>Beneficiary login.</strong> Use your StartupGrowth account.
          Scheme pages stay open without an account.
        </span>
      </div>

      {forgotMode ? (
        <div className="forgot-panel">
          <h2 className="forgot-panel__title">Forgot password</h2>
          <p className="forgot-panel__text">
            Enter your email address. If an account exists for it, we will send
            a password reset link.
          </p>

          <form className="auth-form" onSubmit={handleResetSubmit} noValidate>
            <FormField
              id="reset-email"
              label="Email address"
              type="email"
              icon={Mail}
              value={resetEmail}
              onChange={(event) => {
                setResetEmail(event.target.value);
                setResetError('');
                setResetNotice(null);
              }}
              placeholder="you@example.com"
              autoComplete="email"
              error={resetError}
            />

            {resetNotice ? (
              <div
                className={`form-notice${
                  resetNotice.tone === 'error' ? ' form-notice--error' : ''
                }`}
                role={resetNotice.tone === 'error' ? 'alert' : 'status'}
              >
                <Info size={18} aria-hidden="true" />
                <p>{resetNotice.text}</p>
              </div>
            ) : null}

            <div className="forgot-panel__actions">
              <button
                type="submit"
                className="btn btn--primary"
                disabled={resetBusy || resetCooldown > 0}
              >
                {resetBusy
                  ? 'Sending...'
                  : resetCooldown > 0
                    ? `Wait ${resetCooldown}s`
                    : 'Send reset link'}
                <ArrowRight size={18} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="btn btn--text"
                onClick={() => setForgotMode(false)}
              >
                Back to login
              </button>
            </div>
          </form>
        </div>
      ) : (
        <>
          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <FormField
              id="email"
              label="Email address"
              type="email"
              icon={Mail}
              value={form.email}
              onChange={updateField('email')}
              placeholder="you@example.com"
              autoComplete="email"
              error={errors.email}
            />

            <PasswordField
              id="password"
              label="Password"
              value={form.password}
              onChange={updateField('password')}
              placeholder="Enter your password"
              autoComplete="current-password"
              error={errors.password}
            />

            <div className="auth-form__meta">
              <label className="checkbox" htmlFor="remember">
                <input
                  id="remember"
                  name="remember"
                  type="checkbox"
                  checked={form.remember}
                  onChange={updateField('remember')}
                />
                <span>Remember me</span>
              </label>

              <button
                type="button"
                className="text-button"
                onClick={openForgotPassword}
              >
                Forgot password?
              </button>
            </div>

            {notice ? (
              <div
                className={`form-notice${
                  notice.tone === 'error' ? ' form-notice--error' : ''
                }`}
                role={notice.tone === 'error' ? 'alert' : 'status'}
              >
                <Info size={18} aria-hidden="true" />
                <p>{notice.text}</p>
              </div>
            ) : null}

            <button
              type="submit"
              className="btn btn--primary btn--block"
              disabled={submitting}
            >
              {submitting ? 'Logging in...' : 'Login'}
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          </form>

          <p className="auth-switch">
            New to StartupGrowth? <Link to="/register">Create an account</Link>
          </p>

          <p className="auth-demo-links">
            Just looking for scheme information?{' '}
            <Link to="/schemes">Browse government schemes</Link> without an
            account.
          </p>
        </>
      )}
    </AuthShell>
  );
}
