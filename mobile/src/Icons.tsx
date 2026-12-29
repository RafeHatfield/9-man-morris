import type { ReactNode } from 'react';

const PATHS = {
  back: <path d="M14.5 5L8 12l6.5 7" />,
  undo: <path d="M5 11c4-5 12-4 14 4M5 5.5v5.5h5.5" />,
  flag: <path d="M6.5 20V4.5h11l-3 4 3 4h-11" />,
  rules: (
    <path d="M9 9a3 3 0 1 1 4.5 2.6c-1 .6-1.5 1.2-1.5 2.4M12 17.6v.1" />
  ),
  settings: (
    <>
      <path d="M4 8.5h7M17 8.5h3M4 15.5h3M13 15.5h7" />
      <circle cx="14" cy="8.5" r="2.6" />
      <circle cx="10" cy="15.5" r="2.6" />
    </>
  ),
  about: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 11.5v4M12 8.2v.1" />
    </>
  ),
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof PATHS;

export function Icon({ name }: { name: IconName }) {
  return (
    <svg viewBox="0 0 24 24" className="icon" aria-hidden="true">
      {PATHS[name]}
    </svg>
  );
}
