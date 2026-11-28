import { useEffect, useState } from 'react';
export function ConnectionNotice() {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);
  return online ? null : (
    <div className="connection-notice" role="status">
      Estás sin conexión. Tus borradores de formaciones, ejercicios y diagramas quedan en este
      dispositivo. Volvé a guardar cuando recuperes la conexión.
    </div>
  );
}
