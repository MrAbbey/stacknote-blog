'use client';

import { createContext, useCallback, useContext, useRef, useState } from 'react';

type ToastType = 'success' | 'error' | 'info';
interface ToastItem {
  id: number;
  message: string;
  type: ToastType;
}

interface ToastContextValue {
  toast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextValue>({ toast: () => {} });

export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const idRef = useRef(1);

  const toast = useCallback((message: string, type: ToastType = 'info') => {
    const id = idRef.current++;
    setItems((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setItems((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  }, []);

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div
        className="pointer-events-none fixed bottom-6 right-4 z-[200] flex flex-col items-end gap-2 sm:right-6"
        aria-live="polite"
        role="status"
      >
        {items.map((t) => (
          <div
            key={t.id}
            className={
              'sn-fade-in pointer-events-auto flex items-center gap-2 rounded-btn border px-4 py-2.5 text-body shadow-pop ' +
              (t.type === 'error'
                ? 'border-status-danger/40 bg-[#2A1616] text-[#FCA5A5]'
                : t.type === 'success'
                  ? 'border-status-success/40 bg-[#10261F] text-[#6EE7B7]'
                  : 'border-line bg-surface-elevated text-ink-primary')
            }
          >
            <span
              className={
                'h-1.5 w-1.5 shrink-0 rounded-full ' +
                (t.type === 'error' ? 'bg-status-danger' : t.type === 'success' ? 'bg-status-success' : 'bg-accent')
              }
            />
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
