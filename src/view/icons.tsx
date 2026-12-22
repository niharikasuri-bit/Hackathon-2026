import type { ReactNode } from 'react';
import type { DiseaseKey } from './data';

type P = { size?: number; className?: string };
const base = (size: number) => ({
  width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
  strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true,
});

/** One simple line icon per disease group. */
export function DiseaseIcon({ k, size = 22, className }: P & { k: DiseaseKey | 'all' }) {
  const s = base(size);
  switch (k) {
    case 'all':
      return (<svg {...s} className={className}><rect x="3" y="4" width="18" height="17" rx="2.5" /><path d="M3 9h18M8 2.5v3M16 2.5v3" /><path d="M7.5 13h3M13.5 13h3M7.5 17h3" /></svg>);
    case 'polio': // oral vaccine drop
      return (<svg {...s} className={className}><path d="M12 3.2c3.4 4.3 5.6 7.4 5.6 10.3a5.6 5.6 0 0 1-11.2 0C6.4 10.6 8.6 7.5 12 3.2Z" /><path d="M9.4 14.2a2.7 2.7 0 0 0 2.4 2.6" /></svg>);
    case 'measles': // virus
      return (<svg {...s} className={className}><circle cx="12" cy="12" r="5" /><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7" /><circle cx="10.6" cy="10.8" r=".9" fill="currentColor" /><circle cx="13.6" cy="13.2" r=".9" fill="currentColor" /></svg>);
    case 'malaria': // mosquito
      return (<svg {...s} className={className}><ellipse cx="12" cy="13.5" rx="1.8" ry="5" /><circle cx="12" cy="7" r="1.6" /><path d="M11.3 5.6 9.4 2.8M12.7 5.6l1.9-2.8M10.4 11.5c-2.5-2.2-5.6-2.6-6.9-1.4 1.6 1.7 4.4 2.3 6.9 1.4ZM13.6 11.5c2.5-2.2 5.6-2.6 6.9-1.4-1.6 1.7-4.4 2.3-6.9 1.4ZM10.6 15.5 7 19.5M13.4 15.5l3.6 4" /></svg>);
    case 'ntd': // worm
      return (<svg {...s} className={className}><path d="M4 16.5c2.2 0 2.2-4.2 4.4-4.2s2.2 4.2 4.4 4.2 2.2-4.2 4.4-4.2c1.5 0 2.3 1.6 2.8 3" /><circle cx="19.6" cy="15.3" r=".9" fill="currentColor" /><path d="M5 9.5c1.7-1.8 3.7-1.8 5.2 0" /></svg>);
    case 'vita': // capsule
      return (<svg {...s} className={className}><rect x="3.2" y="8.6" width="17.6" height="6.8" rx="3.4" transform="rotate(-40 12 12)" /><path d="m9.4 9.2 5.2 5.6" /></svg>);
  }
}

type I = P & { name: 'search' | 'filter' | 'chevL' | 'chevR' | 'chevD' | 'today' | 'download' | 'map' | 'close' | 'calendar' | 'link' | 'spark' | 'flag' | 'pin' | 'users' | 'printer' | 'live' | 'info' | 'check' | 'grid' | 'sheet' | 'bell' | 'external' | 'mail' | 'pause' | 'play' };
export function Ico({ name, size = 18, className }: I) {
  const s = base(size);
  const p: Record<I['name'], ReactNode> = {
    search: <><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></>,
    filter: <path d="M4 5h16l-6.2 7.4V19l-3.6-1.8v-4.8L4 5Z" />,
    chevL: <path d="m14.5 6-6 6 6 6" />,
    chevR: <path d="m9.5 6 6 6-6 6" />,
    chevD: <path d="m6 9.5 6 6 6-6" />,
    today: <><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /><circle cx="12" cy="15" r="1.6" fill="currentColor" /></>,
    calendar: <><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4M12 13v5M9.5 15.5h5" /></>,
    download: <path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14" />,
    map: <path d="m9 4.5-5 2v13l5-2 6 2 5-2v-13l-5 2-6-2ZM9 4.5v13M15 6.5v13" />,
    close: <path d="M6 6l12 12M18 6 6 18" />,
    link: <path d="M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.3l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />,
    spark: <path d="M12 3.5 13.9 9l5.6 1.9-5.6 1.9L12 18.5l-1.9-5.7-5.6-1.9L10.1 9 12 3.5ZM18.5 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7.7-2Z" />,
    flag: <path d="M5.5 21V4.5M5.5 4.5h11.5l-2.4 4 2.4 4H5.5" />,
    pin: <><path d="M12 21s6.5-5.6 6.5-11a6.5 6.5 0 0 0-13 0c0 5.4 6.5 11 6.5 11Z" /><circle cx="12" cy="10" r="2.3" /></>,
    users: <><circle cx="9" cy="8.5" r="3.2" /><path d="M3 19.5c.6-3.3 3-5 6-5s5.4 1.7 6 5M15.5 5.6a3.2 3.2 0 0 1 0 5.8M18 14.8c1.6.7 2.6 2.4 3 4.7" /></>,
    printer: <><path d="M7 8.5V3.5h10v5M7 17H4.5v-7.2A1.3 1.3 0 0 1 5.8 8.5h12.4a1.3 1.3 0 0 1 1.3 1.3V17H17" /><rect x="7" y="13.5" width="10" height="7" rx="1" /></>,
    live: <><circle cx="12" cy="12" r="3" fill="currentColor" /><path d="M7.2 7.2a6.8 6.8 0 0 0 0 9.6M16.8 7.2a6.8 6.8 0 0 1 0 9.6" /></>,
    info: <><circle cx="12" cy="12" r="8.5" /><path d="M12 11v5.5M12 7.6v.2" /></>,
    check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
    grid: <><rect x="4" y="4" width="16" height="16" rx="2" /><path d="M4 10h16M10 4v16" /></>,
    sheet: <><path d="M6 3.5h8.5L19 8v12.5H6z" /><path d="M14 3.5V8h5M9 12.5h7M9 16h7" /></>,
    bell: <><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15L6 16.5Z" /><path d="M10 20.5a2 2 0 0 0 4 0" /></>,
    external: <><path d="M13.5 4.5h6v6M19.5 4.5 11 13" /><path d="M17.5 14v4.5a1.5 1.5 0 0 1-1.5 1.5H6a1.5 1.5 0 0 1-1.5-1.5V8.5A1.5 1.5 0 0 1 6 7h4.5" /></>,
    pause: <path d="M9 6v12M15 6v12" strokeWidth={2.4} />,
    play: <path d="M8 5.5v13l10.5-6.5L8 5.5Z" fill="currentColor" />,
    mail: <><rect x="3.5" y="5.5" width="17" height="13" rx="2" /><path d="m4 7 8 6 8-6" /></>,
  };
  return <svg {...s} className={className}>{p[name]}</svg>;
}
