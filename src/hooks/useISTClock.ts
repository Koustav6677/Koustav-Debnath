import { useEffect, useState } from 'react';
import { getISTParts, ISTDateParts } from '../lib/dateUtils';

/**
 * Single lightweight 1-second IST clock hook without memory leaks.
 */
export function useISTClock(): { nowMs: number; ist: ISTDateParts } {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  return { nowMs, ist: getISTParts(nowMs) };
}
