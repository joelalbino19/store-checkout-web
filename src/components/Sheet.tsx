import { useEffect, useRef, type ReactNode } from 'react';

interface SheetProps {
  labelledBy: string;
  className: string;
  onDismiss: () => void;
  children: ReactNode;
}

export const Sheet = ({ labelledBy, className, onDismiss, children }: SheetProps) => {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={labelledBy}
      className={`sheet flex-col overflow-hidden open:flex ${className}`}
      onKeyDown={(event) => {
        if (event.key !== 'Escape') return;
        event.preventDefault();
        onDismiss();
      }}
      onCancel={(event) => {
        event.preventDefault();
        onDismiss();
      }}
    >
      {children}
    </dialog>
  );
};
