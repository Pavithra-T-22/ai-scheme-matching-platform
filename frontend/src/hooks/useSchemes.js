import { useCallback, useEffect, useState } from 'react';
import { fetchSchemes, getCatalogError } from '../lib/catalog.js';

export default function useSchemes() {
  const [schemes, setSchemes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    setLoading(true);
    setError('');

    fetchSchemes()
      .then((data) => {
        if (cancelled) {
          return;
        }

        setSchemes(data);
        setLoading(false);
      })
      .catch((fetchError) => {
        if (cancelled) {
          return;
        }

        setSchemes([]);
        setError(getCatalogError(fetchError));
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const reload = useCallback(() => {
    setReloadKey((current) => current + 1);
  }, []);

  return { schemes, loading, error, reload };
}
