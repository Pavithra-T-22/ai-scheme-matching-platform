import { useCallback, useEffect, useState } from 'react';
import { fetchPartners, getCatalogError } from '../lib/catalog.js';

export default function usePartners() {
  const [partners, setPartners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    setLoading(true);
    setError('');

    fetchPartners()
      .then((data) => {
        if (cancelled) {
          return;
        }

        setPartners(data);
        setLoading(false);
      })
      .catch((fetchError) => {
        if (cancelled) {
          return;
        }

        setPartners([]);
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

  return { partners, loading, error, reload };
}
