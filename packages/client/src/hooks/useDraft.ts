import { useEffect, useRef, useState } from 'react';

/** Local recovery never overwrites the server copy without an explicit restore action. */
export function useDraft<T>(
  key: string,
  value: T,
  enabled: boolean,
  dirty: boolean,
  restore: (value: T) => void,
) {
  const [recovery, setRecovery] = useState<T | null>(null);
  const hydrated = useRef(false);
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;
  useEffect(() => {
    hydrated.current = false;
    try {
      const raw = localStorage.getItem(key);
      setRecovery(raw ? JSON.parse(raw).value : null);
    } catch {
      setRecovery(null);
    }
    hydrated.current = true;
  }, [key]);
  useEffect(() => {
    if (!enabled || !dirty || !hydrated.current || recovery) return;
    try {
      localStorage.setItem(key, JSON.stringify({ savedAt: new Date().toISOString(), value }));
    } catch {
      /* Keep editor usable when storage is full. */
    }
  }, [key, value, enabled, dirty, recovery]);
  useEffect(() => {
    const beforeUnload = (e: BeforeUnloadEvent) => {
      if (dirtyRef.current) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    const click = (e: MouseEvent) => {
      const target = e.target instanceof Element ? e.target.closest('a[href]') : null;
      if (
        target &&
        dirtyRef.current &&
        target.getAttribute('href') !== window.location.pathname &&
        !target.getAttribute('href')?.startsWith('#') &&
        !window.confirm(
          'Tenés cambios sin guardar. ¿Querés salir? Tu borrador queda en este dispositivo.',
        )
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener('beforeunload', beforeUnload);
    document.addEventListener('click', click, true);
    return () => {
      window.removeEventListener('beforeunload', beforeUnload);
      document.removeEventListener('click', click, true);
    };
  }, []);
  const clear = () => {
    try {
      localStorage.removeItem(key);
    } catch {
      /* optional storage */
    }
    setRecovery(null);
  };
  return {
    recovery,
    restore: () => {
      if (recovery) restore(recovery);
      setRecovery(null);
    },
    clear,
  };
}
