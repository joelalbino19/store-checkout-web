import type { ReactNode } from 'react';

interface BackdropProps {
  header: ReactNode;
  back: ReactNode;
  revealed: boolean;
  children: ReactNode;
}

export const Backdrop = ({ header, back, revealed, children }: BackdropProps) => (
  <div className="flex min-h-dvh flex-col bg-ink text-white">
    <div className="mx-auto w-full max-w-xl px-5">
      {header}
      <div
        id="backdrop-details"
        inert={!revealed}
        className={`grid transition-[grid-template-rows,opacity] duration-400 ease-soft ${
          revealed ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="overflow-hidden">{back}</div>
      </div>
    </div>
    <div className="mx-auto flex w-full max-w-xl grow animate-rise flex-col rounded-t-[1.75rem] bg-white px-5 pt-7 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-ink sm:px-8">
      {children}
    </div>
  </div>
);
