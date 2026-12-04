import type { SVGProps } from 'react';

type IconId = 'dashboard' | 'orders' | 'users' | 'products' | 'homepage';
type P = SVGProps<SVGSVGElement> & { id: IconId };

const base = (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden {...props} />
);

export function AdminNavIcon({ id, ...props }: P) {
  switch (id) {
    case 'dashboard':
      return base({
        ...props,
        children: (
          <>
            <rect x="3" y="3" width="7" height="7" rx="1" />
            <rect x="14" y="3" width="7" height="5" rx="1" />
            <rect x="14" y="10" width="7" height="11" rx="1" />
            <rect x="3" y="12" width="7" height="9" rx="1" />
          </>
        ),
      });
    case 'orders':
      return base({
        ...props,
        children: (
          <>
            <path d="M6 2h9l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z" />
            <path d="M14 2v6h6" />
            <path d="M8 12h8M8 16h8" />
          </>
        ),
      });
    case 'users':
      return base({
        ...props,
        children: (
          <>
            <circle cx="9" cy="8" r="4" />
            <path d="M2 21c0-4 3-7 7-7" />
            <circle cx="17.5" cy="10.5" r="3.5" />
            <path d="M14 21c.4-2.7 2.4-4.7 5-5.2" />
          </>
        ),
      });
    case 'homepage':
      return base({
        ...props,
        children: (
          <>
            <rect x="3" y="4" width="18" height="6" rx="1" />
            <rect x="3" y="14" width="8" height="6" rx="1" />
            <rect x="13" y="14" width="8" height="6" rx="1" />
          </>
        ),
      });
    default:
      return base({
        ...props,
        children: (
          <>
            <path d="m7.5 4.4 9 5.2" />
            <path d="M21 8a2 2 0 0 0-1-1.7l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.7l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
            <path d="m3.3 7 8.7 5 8.7-5M12 22V12" />
          </>
        ),
      });
  }
}
