import { useEffect, useState } from 'react';

// Celular (vertical o acostado) y tablet vertical. Tiene que coincidir con styles.css.
export const COMPACT = '(max-width: 860px), (max-height: 500px)';

export default function useCompact() {
  const [compact, setCompact] = useState(() => window.matchMedia(COMPACT).matches);
  useEffect(() => {
    const m = window.matchMedia(COMPACT);
    const on = () => setCompact(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return compact;
}
