import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useNavigate } from 'react-router-dom';
import {
  isSupabaseConfigured,
  setRememberPreference,
  supabase,
} from '../lib/supabase.js';
import { normalizePhone } from '../utils/validation.js';

const AuthContext = createContext(null);

const CONFIG_ERROR =
  'Authentication is not set up. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to the project environment.';

// Columns shown in the UI. The role value is shown only as account information.
// It is never used to grant access here. Row access is enforced by database RLS.
const PROFILE_COLUMNS =
  'id, full_name, phone, state, district, role, created_at';

// Only these profile fields can be sent in an update.
// The database also limits updates with RLS and column privileges.
const PROFILE_UPDATE_FIELDS = ['full_name', 'phone', 'state', 'district'];

function getAuthErrorDetails(error, context = 'default') {
  const code = error?.code || error?.error_code || '';
  const message = error?.message || '';
  const status = error?.status;

  // Supabase sends only a small number of emails each hour when no custom
  // SMTP server is set. This is different from a short request rate limit.
  if (
    code === 'over_email_send_rate_limit' ||
    /email rate limit exceeded/i.test(message)
  ) {
    if (context === 'signup') {
      return {
        kind: 'email_rate_limit',
        message:
          'Email limit reached. Supabase cannot send a confirmation email now because its hourly email limit is full. Wait up to one hour before you try again. Do not submit the form again now.',
      };
    }

    if (context === 'recovery') {
      return {
        kind: 'email_rate_limit',
        message:
          'Email limit reached. Supabase cannot send a reset email now because its hourly email limit is full. Wait up to one hour before you try again. Do not submit the form again now.',
      };
    }

    return {
      kind: 'email_rate_limit',
      message: 'Email limit reached. Wait up to one hour before you try again.',
    };
  }

  if (
    code === 'over_request_rate_limit' ||
    /request rate limit/i.test(message) ||
    status === 429
  ) {
    return {
      kind: 'rate_limit',
      message: 'Too many attempts. Wait a minute and try again.',
    };
  }

  if (code === 'invalid_credentials' || /Invalid login credentials/i.test(message)) {
    return { kind: 'other', message: 'Email or password is not correct.' };
  }

  if (code === 'email_not_confirmed' || /Email not confirmed/i.test(message)) {
    return {
      kind: 'other',
      message:
        'Your email address is not confirmed. Open the confirmation link in your inbox, then try again.',
    };
  }

  if (
    code === 'user_already_exists' ||
    code === 'email_exists' ||
    /already registered/i.test(message)
  ) {
    return {
      kind: 'other',
      message: 'An account with this email already exists. Try logging in instead.',
    };
  }

  if (code === 'weak_password') {
    return {
      kind: 'other',
      message: 'Use a stronger password. Use at least 8 characters with a number.',
    };
  }

  if (code === 'same_password') {
    return {
      kind: 'other',
      message: 'Choose a new password that is different from your current password.',
    };
  }

  if (
    code === 'email_address_invalid' ||
    code === 'validation_failed' ||
    /invalid email/i.test(message)
  ) {
    return { kind: 'other', message: 'Enter a valid email address.' };
  }

  if (/Failed to fetch|NetworkError|Load failed/i.test(message)) {
    return {
      kind: 'other',
      message:
        'Could not reach the authentication service. Check your internet connection and try again.',
    };
  }

  return {
    kind: 'other',
    message: message || 'Something went wrong. Try again.',
  };
}

function mapAuthError(error, context) {
  return getAuthErrorDetails(error, context).message;
}

function getProfileLoadError(error) {
  const message = error?.message || '';

  if (/Failed to fetch|NetworkError|Load failed/i.test(message)) {
    return 'Could not reach the profile service. Check your internet connection and try again.';
  }

  return 'We could not load your profile. Try again.';
}

function getProfileSaveError(error) {
  const code = error?.code || '';
  const message = error?.message || '';

  if (code === '42501' || /permission denied/i.test(message)) {
    return 'You do not have permission to change these profile details.';
  }

  if (/Failed to fetch|NetworkError|Load failed/i.test(message)) {
    return 'Could not reach the profile service. Check your internet connection and try again.';
  }

  return 'We could not save your profile. Try again.';
}

export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [authError, setAuthError] = useState('');
  const [profileReloadKey, setProfileReloadKey] = useState(0);
  // One request at a time for the two email-sending actions.
  const signUpInFlight = useRef(null);
  const resetInFlight = useRef(null);

  useEffect(() => {
    if (!supabase) {
      setAuthError(CONFIG_ERROR);
      setLoading(false);
      return undefined;
    }

    let cancelled = false;

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (cancelled) {
          return;
        }

        if (error) {
          setAuthError(mapAuthError(error));
        }

        setSession(data.session ?? null);
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) {
          return;
        }

        setAuthError(
          'Could not reach the authentication service. Check your internet connection and try again.',
        );
        setLoading(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (event, nextSession) => {
        if (cancelled) {
          return;
        }

        // A password reset email link creates a recovery session.
        if (event === 'PASSWORD_RECOVERY') {
          navigate('/reset-password', { replace: true });
        }

        if (event === 'SIGNED_OUT') {
          setSession(null);
          return;
        }

        if (nextSession) {
          setSession(nextSession);
        }
      },
    );

    return () => {
      cancelled = true;
      listener.subscription.unsubscribe();
    };
  }, [navigate]);

  // Retrieve the signed-in user's own profile row. RLS allows only this row
  // (or all rows for an admin). The browser never passes another user's id.
  useEffect(() => {
    const userId = session?.user?.id;

    if (!supabase || !userId) {
      setProfile(null);
      setProfileError('');
      setProfileLoading(false);
      return undefined;
    }

    let cancelled = false;
    setProfileLoading(true);
    setProfileError('');

    supabase
      .from('profiles')
      .select(PROFILE_COLUMNS)
      .eq('id', userId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancelled) {
          return;
        }

        setProfileLoading(false);

        if (error) {
          setProfile(null);
          setProfileError(getProfileLoadError(error));
          return;
        }

        if (!data) {
          setProfile(null);
          setProfileError(
            'We could not find your beneficiary profile. Try again or contact support.',
          );
          return;
        }

        setProfile(data);
      });

    return () => {
      cancelled = true;
    };
  }, [session?.user?.id, profileReloadKey]);

  const signIn = useCallback(async ({ email, password, remember = true }) => {
    if (!supabase) {
      return { error: CONFIG_ERROR };
    }

    setRememberPreference(remember);

    const { data, error } = await supabase.auth.signInWithPassword({
      email: String(email ?? '').trim().toLowerCase(),
      password,
    });

    if (error) {
      return { error: mapAuthError(error) };
    }

    setAuthError('');
    setSession(data.session ?? null);
    return { error: null, session: data.session ?? null };
  }, []);

  const signUp = useCallback(async ({ fullName, email, phone, password }) => {
    if (!supabase) {
      return { error: CONFIG_ERROR, errorKind: 'config' };
    }

    if (signUpInFlight.current) {
      return signUpInFlight.current;
    }

    const request = (async () => {
      // Public registration creates beneficiary accounts only.
      // The database trigger sets role = 'beneficiary'. No role is sent here.
      const { data, error } = await supabase.auth.signUp({
        email: String(email ?? '').trim().toLowerCase(),
        password,
        options: {
          data: {
            full_name: String(fullName ?? '').trim(),
            phone: normalizePhone(phone),
          },
          emailRedirectTo: `${window.location.origin}/login`,
        },
      });

      if (error) {
        const details = getAuthErrorDetails(error, 'signup');
        return { error: details.message, errorKind: details.kind };
      }

      // Supabase hides existing accounts by returning a user with no identities.
      if (Array.isArray(data.user?.identities) && data.user.identities.length === 0) {
        return {
          error: 'An account with this email already exists. Try logging in instead.',
          errorKind: 'account_exists',
        };
      }

      if (!data.session) {
        return {
          error: null,
          errorKind: null,
          requiresEmailConfirmation: true,
        };
      }

      setSession(data.session);
      return {
        error: null,
        errorKind: null,
        requiresEmailConfirmation: false,
        session: data.session,
      };
    })();

    signUpInFlight.current = request;

    try {
      return await request;
    } finally {
      signUpInFlight.current = null;
    }
  }, []);

  const signOut = useCallback(async () => {
    if (!supabase) {
      return { error: CONFIG_ERROR };
    }

    const { error } = await supabase.auth.signOut();

    if (error) {
      return { error: mapAuthError(error) };
    }

    setSession(null);
    setProfile(null);
    return { error: null };
  }, []);

  const requestPasswordReset = useCallback(async (email) => {
    if (!supabase) {
      return { error: CONFIG_ERROR, errorKind: 'config' };
    }

    if (resetInFlight.current) {
      return resetInFlight.current;
    }

    const request = (async () => {
      const { error } = await supabase.auth.resetPasswordForEmail(
        String(email ?? '').trim().toLowerCase(),
        {
          redirectTo: `${window.location.origin}/reset-password`,
        },
      );

      if (error) {
        const details = getAuthErrorDetails(error, 'recovery');
        return { error: details.message, errorKind: details.kind };
      }

      return { error: null, errorKind: null };
    })();

    resetInFlight.current = request;

    try {
      return await request;
    } finally {
      resetInFlight.current = null;
    }
  }, []);

  const updatePassword = useCallback(async (password) => {
    if (!supabase) {
      return { error: CONFIG_ERROR };
    }

    const { error } = await supabase.auth.updateUser({ password });

    if (error) {
      return { error: mapAuthError(error) };
    }

    return { error: null };
  }, []);

  const updateProfile = useCallback(async (fields) => {
    if (!supabase) {
      return { error: CONFIG_ERROR };
    }

    const { data: sessionData } = await supabase.auth.getSession();
    const currentUser = sessionData.session?.user;

    if (!currentUser) {
      return { error: 'Your session has ended. Log in again.' };
    }

    const payload = {};

    for (const key of PROFILE_UPDATE_FIELDS) {
      if (!Object.prototype.hasOwnProperty.call(fields, key)) {
        continue;
      }

      const value = typeof fields[key] === 'string' ? fields[key].trim() : '';

      if (key === 'full_name') {
        payload.full_name = value;
      } else if (key === 'phone') {
        payload.phone = normalizePhone(value) || null;
      } else {
        payload[key] = value || null;
      }
    }

    if (
      Object.prototype.hasOwnProperty.call(payload, 'full_name') &&
      !payload.full_name
    ) {
      return { error: 'Enter your full name.' };
    }

    if (Object.keys(payload).length === 0) {
      return { error: 'There are no profile changes to save.' };
    }

    const { data, error } = await supabase
      .from('profiles')
      .update(payload)
      .eq('id', currentUser.id)
      .select(PROFILE_COLUMNS)
      .maybeSingle();

    if (error) {
      return { error: getProfileSaveError(error) };
    }

    if (!data) {
      return {
        error: 'Your profile could not be saved. Make sure you are signed in and try again.',
      };
    }

    setProfile(data);
    return { error: null, data };
  }, []);

  const refreshProfile = useCallback(() => {
    setProfileReloadKey((current) => current + 1);
  }, []);

  const value = useMemo(
    () => ({
      isConfigured: isSupabaseConfigured,
      session,
      user: session?.user ?? null,
      profile,
      loading,
      profileLoading,
      profileError,
      authError,
      signIn,
      signUp,
      signOut,
      requestPasswordReset,
      updatePassword,
      updateProfile,
      refreshProfile,
    }),
    [
      session,
      profile,
      loading,
      profileLoading,
      profileError,
      authError,
      signIn,
      signUp,
      signOut,
      requestPasswordReset,
      updatePassword,
      updateProfile,
      refreshProfile,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider.');
  }

  return context;
}
