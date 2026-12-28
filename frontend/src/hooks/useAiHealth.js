import { useCallback, useEffect, useState } from 'react';
import { fetchAiHealth } from '../lib/aiApi.js';

export default function useAiHealth() {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');

    fetchAiHealth()
      .then((data) => {
        if (cancelled) {
          return;
        }
        setHealth(data);
      })
      .catch((requestError) => {
        if (cancelled) {
          return;
        }
        setHealth(null);
        setError(
          requestError?.message ||
            'Could not reach the AI assistant service. Try again.',
        );
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const reload = useCallback(() => {
    setReloadKey((current) => current + 1);
  }, []);

  return { health, loading, error, reload };
}
