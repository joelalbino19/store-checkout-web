const PATHS = {
  check: 'M14 25l7 7 14-15',
  cross: 'M17 17l14 14M31 17L17 31',
  alert: 'M24 14v13M24 33.5v.5',
  clock: 'M24 15v9l6 4',
};

export type Mark = keyof typeof PATHS;

export const StatusMark = ({ mark, className }: { mark: Mark; className: string }) => (
  <svg
    viewBox="0 0 48 48"
    aria-hidden="true"
    fill="none"
    stroke="currentColor"
    strokeWidth={3.5}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={`size-14 rounded-full lg:size-18 ${className}`}
  >
    {mark === 'clock' && (
      <circle
        cx={24}
        cy={24}
        r={22}
        strokeWidth={2.5}
        pathLength={100}
        strokeDasharray="28 72"
        className="origin-center animate-spin"
      />
    )}
    <path d={PATHS[mark]} pathLength={1} className="animate-draw" />
  </svg>
);
