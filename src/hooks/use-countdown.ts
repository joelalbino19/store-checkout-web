import { useEffect, useState } from 'react';

export const useCountdown = (seconds: number, active: boolean, onFinish: () => void): number => {
  const [remaining, setRemaining] = useState(seconds);

  useEffect(() => {
    if (!active) return;
    const timer = setTimeout(
      () => (remaining > 1 ? setRemaining(remaining - 1) : onFinish()),
      1000,
    );
    return () => clearTimeout(timer);
  }, [active, remaining, onFinish]);

  return remaining;
};
