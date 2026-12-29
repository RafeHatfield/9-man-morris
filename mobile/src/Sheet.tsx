/** Dwindle's cream panel, over a dimmed table. A real modal dialog underneath. */

import { useEffect, useRef, type ReactNode } from 'react';

export interface SheetProps {
  title: string;
  /** Omit for a sheet that only its own buttons can leave. */
  onClose?: () => void;
  className?: string;
  /** Drawn on the dimmed table, behind the panel. */
  behind?: ReactNode;
  children: ReactNode;
}

export function Sheet({ title, onClose, className = '', behind, children }: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className={`sheet ${className}`}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose?.();
      }}
      // The panel fills the dialog, so a tap on the dialog itself is outside it.
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      {behind}
      <div className="panel">
        <h2>{title}</h2>
        {children}
        {onClose && (
          <button type="button" className="link" onClick={onClose}>
            Done
          </button>
        )}
      </div>
    </dialog>
  );
}
