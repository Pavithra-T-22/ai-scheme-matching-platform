import { useCallback, useEffect, useState } from 'react';

// Blocks repeated email requests for a short time after a success or a
// rate-limit error. This stops double clicks and fast retry loops.
export default function useCooldown() {
  const [until, setUntil] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const secondsLeft = Math.max(0, Math.ceil((until - now) / 1000));

  useEffect(() => {
    if (secondsLeft <= 0) {
      return undefined;
    }

    const timer = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(timer);
  }, [secondsLeft]);

  const startCooldown = useCallback((seconds) => {
    const current = Date.now();
    setNow(current);
    setUntil(current + seconds * 1000);
  }, []);

  return { secondsLeft, startCooldown };
}
