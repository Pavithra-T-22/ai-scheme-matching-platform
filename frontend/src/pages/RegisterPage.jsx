import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Info, Mail, Phone, UserRound } from 'lucide-react';
import AuthShell from '../components/auth/AuthShell.jsx';
import FormField from '../components/auth/FormField.jsx';
import PasswordField from '../components/auth/PasswordField.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import useCooldown from '../hooks/useCooldown.js';
import usePageTitle from '../hooks/usePageTitle.js';
import {
  focusFirstInvalidField,
  validateRegistration,
} from '../utils/validation.js';

export default function RegisterPage() {
  usePageTitle('Create Account | StartupGrowth');

  const navigate = useNavigate();
  const { signUp, session, loading } = useAuth();
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const { secondsLeft, startCooldown } = useCooldown();

  useEffect(() => {
    if (!loading && session) {
      navigate('/beneficiary', { replace: true });
    }
  }, [loading, session, navigate]);

  function updateField(field) {
    return (event) => {
      const { value } = event.target;

      setForm((current) => ({ ...current, [field]: value }));
      setErrors((current) =>
        current[field] ? { ...current, [field]: undefined } : current,
      );
      setNotice(null);
    };
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (submittingRef.current || secondsLeft > 0) {
      return;
    }

    const nextErrors = validateRegistration(form);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      setNotice(null);
      focusFirstInvalidField(nextErrors, [
        'fullName',
        'email',
        'phone',
        'password',
        'confirmPassword',
      ]);
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    setNotice(null);

    try {
      const { error, requiresEmailConfirmation, errorKind } = await signUp({
        fullName: form.fullName,
        email: form.email,
        phone: form.phone,
        password: form.password,
      });

      if (error) {
        setNotice({ tone: 'error', text: error });

        // Stop fast retry loops after a rate-limit error.
        if (errorKind === 'email_rate_limit' || errorKind === 'rate_limit') {
          startCooldown(60);
        }
        return;
      }

      if (requiresEmailConfirmation) {
        setNotice({
          tone: 'info',
          text: 'Account created. Check your email inbox for a confirmation link. After you confirm your email, you can log in.',
        });
        setErrors({});
        setForm((current) => ({
          ...current,
          password: '',
          confirmPassword: '',
        }));
        // Do not send a second confirmation email right away.
        startCooldown(60);
        return;
      }

      navigate('/beneficiary', { replace: true });
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      eyebrow="Get started"
      title="Create your StartupGrowth account"
      subtitle="Set up your profile to check eligibility, compare schemes, and save your shortlist."
    >
      <div className="preview-banner" role="note">
        <Info size={16} aria-hidden="true" />
        <span>
          <strong>Beneficiary accounts only.</strong> Public sign-up never
          creates an administrator account.
        </span>
      </div>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <FormField
          id="fullName"
          label="Full name"
          icon={UserRound}
          value={form.fullName}
          onChange={updateField('fullName')}
          placeholder="Enter your full name"
          autoComplete="name"
          error={errors.fullName}
        />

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

        <FormField
          id="phone"
          label="Phone number"
          type="tel"
          icon={Phone}
          value={form.phone}
          onChange={updateField('phone')}
          placeholder="10-digit mobile number"
          autoComplete="tel"
          error={errors.phone}
        />

        <PasswordField
          id="password"
          label="Password"
          value={form.password}
          onChange={updateField('password')}
          placeholder="Create a password"
          autoComplete="new-password"
          error={errors.password}
          hint="Use at least 8 characters, including a number."
        />

        <PasswordField
          id="confirmPassword"
          label="Confirm password"
          value={form.confirmPassword}
          onChange={updateField('confirmPassword')}
          placeholder="Enter your password again"
          autoComplete="new-password"
          error={errors.confirmPassword}
        />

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
          disabled={submitting || secondsLeft > 0}
        >
          {submitting
            ? 'Creating account...'
            : secondsLeft > 0
              ? `Wait ${secondsLeft}s`
              : 'Create Account'}
          <ArrowRight size={18} aria-hidden="true" />
        </button>
      </form>

      <p className="auth-switch">
        Already have an account? <Link to="/login">Login</Link>
      </p>
    </AuthShell>
  );
}
