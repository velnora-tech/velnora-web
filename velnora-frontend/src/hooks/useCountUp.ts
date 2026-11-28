// hooks/useCountUp.ts — reusable animated counter hook
'use client';
import { useEffect, useRef, useState } from 'react';

export function useCountUp(end: number, duration = 2000, start = 0) {
  const [count, setCount] = useState(start);
  const ref = useRef<NodeJS.Timeout | null>(null);
  const hasStarted = useRef(false);

  const startCount = () => {
    if (hasStarted.current) return;
    hasStarted.current = true;
    const steps = 60;
    const increment = (end - start) / steps;
    let current = start;
    const interval = duration / steps;
    ref.current = setInterval(() => {
      current += increment;
      if (current >= end) {
        setCount(end);
        clearInterval(ref.current!);
      } else {
        setCount(Math.floor(current));
      }
    }, interval);
  };

  useEffect(() => () => { if (ref.current) clearInterval(ref.current); }, []);

  return { count, startCount };
}
