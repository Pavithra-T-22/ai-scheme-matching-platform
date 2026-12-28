import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Info } from 'lucide-react';
import AuthShell from '../components/auth/AuthShell.jsx';
import PasswordField from '../components/auth/PasswordField.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import usePageTitle from '../hooks/usePageTitle.js';
import {
  focusFirstInvalidField,
  validatePasswordReset,
} from '../utils/validation.js';

export default function ResetPasswordPage() {
  usePageTitle('Reset Password | StartupGrowth');

  const navigate = useNavigate();
  const { session, loading, updatePassword } = useAuth();
  const [form, setForm] = useState({ password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function updateField(field) {
    return (event) => {
      const { value } = event.target;

      setForm((current) => ({ ...current, [field]: value }));
      setErrors((current) =>
        current[field] ? { ...current, [field]: undefined } : current,
      );
      setNotice('');
    };
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const nextErrors = validatePasswordReset(form);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      setNotice('');
      focusFirstInvalidField(nextErrors, ['password', 'confirmPassword']);
      return;
    }

    setSubmitting(true);
    setNotice('');

    const { error } = await updatePassword(form.password);

    setSubmitting(false);

    if (error) {
      setNotice(error);
      return;
    }

    navigate('/beneficiary', { replace: true });
  }

  if (loading) {
    return (
      <AuthShell
        eyebrow="Password reset"
        title="Checking your reset link"
        subtitle="Please wait while we check your session."
      >
        <div className="form-notice" role="status">
          <Info size={18} aria-hidden="true" />
          <p>Checking your reset link...</p>
        </div>
      </AuthShell>
    );
  }

  if (!session) {
    return (
      <AuthShell
        eyebrow="Password reset"
        title="Reset link is not valid"
        subtitle="The link may have expired, or it was already used."
      >
        <div className="form-notice form-notice--error" role="alert">
          <Info size={18} aria-hidden="true" />
          <p>Request a new password reset link from the login page.</p>
        </div>

        <p className="auth-switch">
          <Link to="/login">Back to login</Link>
        </p>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      eyebrow="Password reset"
      title="Set a new password"
      subtitle="Choose a new password for your StartupGrowth beneficiary account."
    >
      <div className="preview-banner" role="note">
        <Info size={16} aria-hidden="true" />
        <span>
          <strong>Secure reset.</strong> Your new password is saved with
          Supabase authentication.
        </span>
      </div>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <PasswordField
          id="password"
          label="New password"
          value={form.password}
          onChange={updateField('password')}
          placeholder="Create a new password"
          autoComplete="new-password"
          error={errors.password}
          hint="Use at least 8 characters, including a number."
        />

        <PasswordField
          id="confirmPassword"
          label="Confirm new password"
          value={form.confirmPassword}
          onChange={updateField('confirmPassword')}
          placeholder="Enter your new password again"
          autoComplete="new-password"
          error={errors.confirmPassword}
        />

        {notice ? (
          <div className="form-notice form-notice--error" role="alert">
            <Info size={18} aria-hidden="true" />
            <p>{notice}</p>
          </div>
        ) : null}

        <button
          type="submit"
          className="btn btn--primary btn--block"
          disabled={submitting}
        >
          {submitting ? 'Updating password...' : 'Update password'}
          <ArrowRight size={18} aria-hidden="true" />
        </button>
      </form>
    </AuthShell>
  );
}
