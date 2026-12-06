/* eslint-disable react-refresh/only-export-components -- shared helpers next to components */
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2 } from 'lucide-react';

type Listener = (msg: string) => void;
const listeners = new Set<Listener>();

/** Client-side confirmation feedback. No data access. */
export function toast(msg: string) {
  listeners.forEach((l) => l(msg));
}

export function ToastHost() {
  const [items, setItems] = useState<{ id: number; msg: string }[]>([]);
  useEffect(() => {
    let n = 0;
    const l: Listener = (msg) => {
      const id = ++n;
      setItems((a) => [...a.slice(-2), { id, msg }]);
      window.setTimeout(() => setItems((a) => a.filter((x) => x.id !== id)), 3200);
    };
    listeners.add(l);
    return () => { listeners.delete(l); };
  }, []);
  if (typeof document === 'undefined') return null;
  return createPortal(
    <div className="c-toasts" role="status" aria-live="polite">
      {items.map((i) => (
        <div key={i.id} className="c-toast"><CheckCircle2 size={18} /><span>{i.msg}</span></div>
      ))}
    </div>,
    document.body,
  );
}
