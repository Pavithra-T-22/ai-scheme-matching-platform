import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

if (!isSupabaseConfigured) {
  console.warn(
    'Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
  );
}

const REMEMBER_KEY = 'startupgrowth-remember';

export function setRememberPreference(remember) {
  try {
    window.localStorage.setItem(REMEMBER_KEY, remember ? '1' : '0');
  } catch {
    // Browser storage can be blocked. Default persistence still works.
  }
}

function shouldRemember() {
  try {
    return window.localStorage.getItem(REMEMBER_KEY) !== '0';
  } catch {
    return true;
  }
}

// "Remember me" chooses where the Supabase session is stored.
// Checked: browser storage. Unchecked: this tab's session storage.
const authStorage = {
  getItem(key) {
    try {
      return (
        window.sessionStorage.getItem(key) ?? window.localStorage.getItem(key)
      );
    } catch {
      return null;
    }
  },
  setItem(key, value) {
    try {
      if (shouldRemember()) {
        window.localStorage.setItem(key, value);
        window.sessionStorage.removeItem(key);
      } else {
        window.sessionStorage.setItem(key, value);
        window.localStorage.removeItem(key);
      }
    } catch {
      // Ignore storage errors. The session still works in memory.
    }
  },
  removeItem(key) {
    try {
      window.localStorage.removeItem(key);
      window.sessionStorage.removeItem(key);
    } catch {
      // Ignore storage errors.
    }
  },
};

// Only the publishable (anon) key is used here.
// Never place a service role key in frontend code.
export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storage: authStorage,
        storageKey: 'startupgrowth-auth',
      },
    })
  : null;
