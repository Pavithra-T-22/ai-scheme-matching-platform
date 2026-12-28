import { useState } from 'react';
import { AlertCircle, Info, RotateCcw, Save } from 'lucide-react';
import DashboardNotice from '../../components/dashboard/DashboardNotice.jsx';
import DashboardPanel from '../../components/dashboard/DashboardPanel.jsx';
import PageHeader from '../../components/dashboard/PageHeader.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import usePageTitle from '../../hooks/usePageTitle.js';
import { validateProfile } from '../../utils/validation.js';

function getInitials(name) {
  const parts = String(name ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 0) {
    return 'SG';
  }

  const first = parts[0][0] ?? '';
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return `${first}${last}`.toUpperCase() || 'SG';
}

function formatMemberSince(value) {
  if (!value) {
    return '—';
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '—';
  }

  return new Intl.DateTimeFormat('en-IN', {
    month: 'long',
    year: 'numeric',
  }).format(date);
}

function profileToForm(profile) {
  return {
    fullName: profile?.full_name ?? '',
    phone: profile?.phone ?? '',
    state: profile?.state ?? '',
    district: profile?.district ?? '',
  };
}

function getCompletion(fields) {
  const values = [fields.fullName, fields.phone, fields.state, fields.district];
  const filled = values.filter((value) => String(value ?? '').trim() !== '').length;
  return Math.round((filled / values.length) * 100);
}

function ProfileForm({ profile, user }) {
  const { updateProfile } = useAuth();
  const [form, setForm] = useState(() => profileToForm(profile));
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const completion = getCompletion(form);
  const displayName = form.fullName.trim() || profile.full_name || 'Beneficiary';
  const location =
    [form.state.trim(), form.district.trim()].filter(Boolean).join(', ') ||
    'Not added yet';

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

    const nextErrors = validateProfile(form);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      setNotice(null);
      const firstField = nextErrors.fullName
        ? 'profile-full-name'
        : nextErrors.phone
          ? 'profile-phone'
          : null;

      if (firstField) {
        document.getElementById(firstField)?.focus();
      }
      return;
    }

    setSubmitting(true);
    setNotice(null);

    const { data, error } = await updateProfile({
      full_name: form.fullName,
      phone: form.phone,
      state: form.state,
      district: form.district,
    });

    setSubmitting(false);

    if (error) {
      setNotice({ tone: 'error', text: error });
      return;
    }

    setErrors({});
    setForm(profileToForm(data));
    setNotice({
      tone: 'success',
      text: 'Profile saved. Your details are updated.',
    });
  }

  function handleReset() {
    setForm(profileToForm(profile));
    setErrors({});
    setNotice(null);
  }

  return (
    <>
      {notice ? (
        <DashboardNotice
          variant={notice.tone === 'error' ? 'action' : 'demo'}
          role={notice.tone === 'error' ? 'alert' : 'status'}
        >
          {notice.text}
        </DashboardNotice>
      ) : null}

      <div className="dash-grid dash-grid--sidebar">
        <div className="dash-stack">
          <DashboardPanel>
            <div className="bd-profile-card">
              <span className="dash-avatar dash-avatar--xl">
                {getInitials(displayName)}
              </span>
              <h2>{displayName}</h2>
              <p className="bd-profile-card__role">Beneficiary account</p>
              <span className="dash-soft-tag">Beneficiary</span>

              <div className="bd-profile-progress">
                <div>
                  <span>Profile completion</span>
                  <strong>{completion}%</strong>
                </div>
                <div className="bd-progress" aria-hidden="true">
                  <span style={{ width: `${completion}%` }} />
                </div>
              </div>

              <dl className="bd-detail-list">
                <div>
                  <dt>Location</dt>
                  <dd>{location}</dd>
                </div>
                <div>
                  <dt>Account</dt>
                  <dd>Beneficiary</dd>
                </div>
                <div>
                  <dt>Member since</dt>
                  <dd>{formatMemberSince(profile.created_at)}</dd>
                </div>
              </dl>

              <p className="bd-profile-card__note">
                <Info size={14} aria-hidden="true" />
                Only you can change these profile details.
              </p>
            </div>
          </DashboardPanel>
        </div>

        <DashboardPanel
          title="Profile details"
          description="Update your personal and location details. Your data is stored in your StartupGrowth account."
        >
          <form className="dash-form" onSubmit={handleSubmit} noValidate>
            <h3 className="bd-form-section-title">Personal details</h3>
            <div className="dash-form-grid">
              <div className="dash-field">
                <label htmlFor="profile-full-name">Full name</label>
                <input
                  id="profile-full-name"
                  className="dash-input"
                  type="text"
                  value={form.fullName}
                  onChange={updateField('fullName')}
                  autoComplete="name"
                  maxLength={120}
                  aria-invalid={errors.fullName ? 'true' : undefined}
                  aria-describedby={
                    errors.fullName ? 'profile-full-name-error' : undefined
                  }
                />
                {errors.fullName ? (
                  <p
                    className="dash-field__error"
                    id="profile-full-name-error"
                  >
                    <AlertCircle size={14} aria-hidden="true" />
                    <span>{errors.fullName}</span>
                  </p>
                ) : null}
              </div>

              <div className="dash-field">
                <label htmlFor="profile-email">Email address (login)</label>
                <input
                  id="profile-email"
                  className="dash-input"
                  type="email"
                  value={user?.email ?? ''}
                  readOnly
                  autoComplete="email"
                />
                <p className="dash-field__hint">
                  Email is used to log in and cannot be changed here.
                </p>
              </div>

              <div className="dash-field">
                <label htmlFor="profile-phone">Phone number</label>
                <input
                  id="profile-phone"
                  className="dash-input"
                  type="tel"
                  value={form.phone}
                  onChange={updateField('phone')}
                  autoComplete="tel"
                  placeholder="10-digit mobile number"
                  aria-invalid={errors.phone ? 'true' : undefined}
                  aria-describedby={
                    errors.phone ? 'profile-phone-error' : undefined
                  }
                />
                {errors.phone ? (
                  <p className="dash-field__error" id="profile-phone-error">
                    <AlertCircle size={14} aria-hidden="true" />
                    <span>{errors.phone}</span>
                  </p>
                ) : null}
              </div>
            </div>

            <h3 className="bd-form-section-title">Location details</h3>
            <div className="dash-form-grid">
              <div className="dash-field">
                <label htmlFor="profile-state">State</label>
                <input
                  id="profile-state"
                  className="dash-input"
                  type="text"
                  value={form.state}
                  onChange={updateField('state')}
                  autoComplete="address-level1"
                  placeholder="For example, Maharashtra"
                  maxLength={80}
                />
              </div>

              <div className="dash-field">
                <label htmlFor="profile-district">District</label>
                <input
                  id="profile-district"
                  className="dash-input"
                  type="text"
                  value={form.district}
                  onChange={updateField('district')}
                  autoComplete="address-level2"
                  placeholder="For example, Pune"
                  maxLength={80}
                />
              </div>
            </div>

            <div className="dash-form-actions">
              <button
                type="submit"
                className="dash-btn dash-btn--primary"
                disabled={submitting}
              >
                <Save size={16} aria-hidden="true" />
                {submitting ? 'Saving...' : 'Save changes'}
              </button>
              <button
                type="button"
                className="dash-btn dash-btn--outline"
                onClick={handleReset}
                disabled={submitting}
              >
                <RotateCcw size={15} aria-hidden="true" />
                Reset
              </button>
            </div>
          </form>
        </DashboardPanel>
      </div>
    </>
  );
}

export default function BeneficiaryProfilePage() {
  usePageTitle('My Profile | StartupGrowth');

  const { user, profile, profileLoading, profileError, refreshProfile } =
    useAuth();

  return (
    <>
      <PageHeader
        title="My Profile"
        description="Review and update your personal and location details. Your data is stored in your StartupGrowth account."
      />

      {!profile && profileLoading ? (
        <DashboardNotice role="status">
          Loading your profile...
        </DashboardNotice>
      ) : null}

      {!profile && !profileLoading && profileError ? (
        <>
          <DashboardNotice variant="action" role="alert">
            {profileError}
          </DashboardNotice>
          <button
            type="button"
            className="dash-btn dash-btn--outline"
            onClick={refreshProfile}
          >
            <RotateCcw size={15} aria-hidden="true" />
            Try again
          </button>
        </>
      ) : null}

      {profile ? (
        <ProfileForm key={profile.id} profile={profile} user={user} />
      ) : null}
    </>
  );
}
