// src/ui/ViewportGate.tsx
import { useEffect, useState, type ReactNode } from 'react';

const MIN_WIDTH = 960;

export function ViewportGate({ children }: { children: ReactNode }) {
  const [tooNarrow, setTooNarrow] = useState(
    typeof window !== 'undefined' ? window.innerWidth < MIN_WIDTH : false,
  );

  useEffect(() => {
    const onResize = (): void => setTooNarrow(window.innerWidth < MIN_WIDTH);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  if (tooNarrow) {
    return (
      <div className="viewport-gate">
        <h1>BIT WARRIOR</h1>
        <p>Desktop only.</p>
        <p>Please open this game on a screen at least {MIN_WIDTH}px wide.</p>
        <p style={{ opacity: 0.6, marginTop: '2rem' }}>
          Your current width: {typeof window !== 'undefined' ? window.innerWidth : '?'}px
        </p>
      </div>
    );
  }
  return <>{children}</>;
}
