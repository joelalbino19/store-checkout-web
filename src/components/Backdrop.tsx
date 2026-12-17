import type { ReactNode } from 'react';

interface BackdropProps {
  header: ReactNode;
  back: ReactNode;
  revealed: boolean;
  children: ReactNode;
}

export const Backdrop = ({ header, back, revealed, children }: BackdropProps) => (
  <div className="flex min-h-0 flex-col overflow-y-auto">
    <div className="px-5 sm:px-8">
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
    <div className="flex grow animate-rise flex-col rounded-t-[1.75rem] bg-white px-5 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-ink sm:px-8">
      {children}
    </div>
  </div>
);
