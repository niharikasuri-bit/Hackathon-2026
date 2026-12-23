import { useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, FormEvent, ReactNode, RefObject } from 'react';
import { Button, MultiSelectDropdown, Toggle } from '@egovernments/digit-ui-components';
import { LOGO } from '../logo';
import {
  CAMPAIGNS, COUNTRIES, DISEASES, PARTNERS, SOURCES, countryOf, cyclesOf, diseaseOf, diseasesOf, hasDisease, kindOf, download, fmt, fmtRange,
  fromDay, googleCalUrl, outlookCalUrl, partnerOf, span, statusOf, toDay, toIcs, todayDay,
  type Campaign, type DiseaseKey, type Source,
} from './data';
import { DiseaseIcon, Ico } from './icons';
import { Globe, type CountryInfo } from './Globe';
import './cal.css';

/* ------------------------------------------------------------------ */
/* Dates                                                               */
/* ------------------------------------------------------------------ */

const DAY_MS = 86_400_000;
const mk = (y: number, m: number, d: number) => Math.round(Date.UTC(y, m, d) / DAY_MS);
const parts = (n: number) => {
  const d = fromDay(n);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(), wd: (d.getUTCDay() + 6) % 7 };
};
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const WEEKDAYS_LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const DATA_START = toDay('2026-10-01');
const DATA_END = toDay('2027-12-31');

type View = 'day' | 'week' | 'month' | 'year' | 'timeline';
const VIEWS: { key: View; label: string; key2: string }[] = [
  { key: 'day', label: 'Day', key2: 'D' },
  { key: 'week', label: 'Week', key2: 'W' },
  { key: 'month', label: 'Month', key2: 'M' },
  { key: 'year', label: 'Year', key2: 'Y' },
];

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
const roundsIn = (c: Campaign) => c.rounds.map((r) => ({ s: toDay(r.start), e: toDay(r.end) }));
const runningOn = (list: Campaign[], day: number) => list.filter((c) => roundsIn(c).some((r) => r.s <= day && day <= r.e));

/* ------------------------------------------------------------------ */
/* Small pieces                                                        */
/* ------------------------------------------------------------------ */

export function Logo({ id, size = 'md' }: { id: string; size?: 'sm' | 'md' | 'lg' }) {
  const p = partnerOf(id);
  return (
    <span className={`hcal-logo hcal-logo--${size}`}>
      <img src={p.logo} alt={size === 'sm' ? '' : p.name} />
    </span>
  );
}

const SOURCE_CLASS: Record<Source, string> = {
  'HCM Console': 'hcm', DHIS2: 'dhis2', CommCare: 'commcare', Reveal: 'reveal', 'Non-digital': 'paper',
};
const sourceLabel = (s: Source) => (s === 'Non-digital' ? 'Non-digital campaign' : s === 'HCM Console' ? 'DIGIT HCM' : s);
function SourceTag({ s }: { s: Source }) {
  return <span className={`hcal-src hcal-src--${SOURCE_CLASS[s]}`}>{sourceLabel(s)}</span>;
}

function Check({ on, onChange, children, count }: { on: boolean; onChange: () => void; children: ReactNode; count?: number }) {
  return (
    <label className={`hcal-check${on ? ' is-on' : ''}`}>
      <input type="checkbox" checked={on} onChange={onChange} />
      <span className="hcal-check-box" aria-hidden>{on && <Ico name="check" size={13} />}</span>
      <span className="hcal-check-label">{children}</span>
      {count != null && <span className="hcal-check-n">{count}</span>}
    </label>
  );
}
/** A filter on the DIGIT MultiSelectDropdown: search, tick, picks shown as chips with Clear All (as in attendance). */
function MsFilter({ label, allLabel, options, value, onChange }: { label: string; allLabel: string; options: { code: string; name: string }[]; value: string[]; onChange: (v: string[]) => void }) {
  // The DIGIT dropdown searches and shows t(code), so codes are turned into their names.
  const t = (x: string) => (x === 'NO_RESULTS_FOUND' ? 'No results found' : options.find((o) => o.code === x)?.name ?? x);
  return (
    <>
      <h3 className="hcal-dd-label">{label}</h3>
      <div className="hcal-country-ms">
        <MultiSelectDropdown options={options} optionsKey="name" chipsKey="name" isSearchable disablePortal
          selected={options.filter((o) => value.includes(o.code))} defaultLabel={allLabel}
          config={{ isDropdownWithChip: true, numberOfChips: 3, clearLabel: 'Clear All' }}
          onSelect={(picked: [unknown, { code: string }][]) => onChange((picked ?? []).map((x) => x[1].code))}
          t={t} />
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

/** country: show only that country's campaigns, inside another page (no header, globe or country filter). */
export function ViewMode({ country, back, heading, allCountries, onCountry }: { country?: string; back?: ReactNode; heading?: ReactNode; allCountries?: boolean; onCountry?: (codes: string[]) => void } = {}) {
  const emb = !!country || !!allCountries;
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [pickOpen, setPickOpen] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  useEffect(() => {
    if (!pickOpen) return;
    const out = (e: MouseEvent) => { if (!(e.target as HTMLElement).closest('.hcal-datebox')) setPickOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); setPickOpen(false); document.querySelector<HTMLElement>('.hcal-datefield')?.focus(); } };
    document.addEventListener('mousedown', out); document.addEventListener('keydown', key, true);
    return () => { document.removeEventListener('mousedown', out); document.removeEventListener('keydown', key, true); };
  }, [pickOpen]);
  useEffect(() => {
    if (!filtersOpen) return;
    document.querySelector<HTMLElement>('.hcal-filter-close')?.focus();
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { setFiltersOpen(false); document.querySelector<HTMLElement>('.hcal-filter-toggle')?.focus(); } };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, [filtersOpen]);
  const today = useMemo(() => todayDay(), []);
  const [view, setView] = useState<View>('month');
  // "See It on the Calendar" opens the calendar on the new campaign's first day.
  const [cursor, setCursor] = useState(() => { const g = sessionStorage.getItem('hcc-goto'); return g ? toDay(g) : today; });
  useEffect(() => { sessionStorage.removeItem('hcc-goto'); }, []);
  const [dz, setDz] = useState<DiseaseKey[]>([]);
  const tab: DiseaseKey | 'all' = dz.length === 1 ? dz[0] : 'all';
  const setTab = (k: DiseaseKey | 'all') => { setKd([]); setDz(k === 'all' ? [] : [k]); };
  /* campaign types picked one by one, under their disease */
  const [kd, setKd] = useState<string[]>([]);
  const fits = (c: Campaign) => (!dz.length || diseasesOf(c).some((x) => dz.includes(x))) && (!kd.length || kd.includes(kindOf(c)));
  const [q, setQ] = useState('');
  const [partners, setPartners] = useState<string[]>([]);
  const [sources, setSources] = useState<Source[]>([]);
  const codes = useMemo(() => (country ? country.split(',') : []), [country]);
  const [countries, setCountries] = useState<string[]>(codes);
  useEffect(() => { setCountries(codes); }, [codes]);
  const [selected, setSelected] = useState<string | null>(null);
  const [tip, setTip] = useState<{ id: string; x: number; y: number } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const search = useRef<HTMLInputElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);

  /* filtering */
  const anyCountry = useMemo(() => {
    const n = q.trim().toLowerCase();
    return CAMPAIGNS.filter((c) => {
      if (partners.length && !partners.includes(c.partner)) return false;
      if (sources.length && !sources.includes(c.source)) return false;
      if (n) {
        const p = partnerOf(c.partner);
        const hay = [c.code, c.name, c.intervention, p.name, p.short, countryOf(c.country).name, ...c.districts, diseasesOf(c).map((x) => diseaseOf(x).label).join(' '), c.source].join(' ').toLowerCase();
        if (!hay.includes(n)) return false;
      }
      return true;
    }).filter(fits);
  }, [q, partners, sources, dz, kd]);
  const base = useMemo(() => CAMPAIGNS.filter((c) => !countries.length || countries.includes(c.country)).filter((c) => {
    const n = q.trim().toLowerCase();
    if (partners.length && !partners.includes(c.partner)) return false;
    if (sources.length && !sources.includes(c.source)) return false;
    if (n) {
      const p = partnerOf(c.partner);
      const hay = [c.code, c.name, c.intervention, p.name, p.short, countryOf(c.country).name, ...c.districts, diseasesOf(c).map((x) => diseaseOf(x).label).join(' '), c.source].join(' ').toLowerCase();
      if (!hay.includes(n)) return false;
    }
    return true;
  }), [q, partners, sources, countries]);
  const list = useMemo(() => base.filter(fits), [base, dz, kd]);
  const filtersOn = partners.length + sources.length + (country ? 0 : countries.length) + (q ? 1 : 0) + dz.length + kd.length;
  const clearAll = () => { setPartners([]); setSources([]); setCountries(codes); setQ(''); setDz([]); setKd([]); };

  /* navigation */
  const cp = parts(cursor);
  const step = (dir: 1 | -1) => {
    setPicked(null);
    if (view === 'day') setCursor(cursor + dir);
    else if (view === 'week') setCursor(cursor + dir * 7);
    else if (view === 'year') setCursor(mk(cp.y + dir, cp.m, 1));
    else if (view === 'timeline') setCursor(mk(cp.y, cp.m + dir * 3, 1));
    else setCursor(mk(cp.y, cp.m + dir, 1));
  };
  const tlEnd = parts(mk(cp.y, cp.m + 6, 0));
  const fieldDate = (() => { const p = parts(cursor); return `${WEEKDAYS[p.wd]}, ${p.d} ${MONTHS[p.m].slice(0, 3)} ${p.y}`; })();
  const title =
    view === 'day' ? `${WEEKDAYS_LONG[cp.wd]}, ${cp.d} ${MONTHS[cp.m]} ${cp.y}`
      : view === 'week' ? weekTitle(cursor)
      : view === 'year' ? String(cp.y)
        : view === 'timeline' ? `${MONTHS[cp.m].slice(0, 3)} ${cp.y} – ${MONTHS[tlEnd.m].slice(0, 3)} ${tlEnd.y}`
          : `${MONTHS[cp.m]} ${cp.y}`;
  // Today only helps once you have moved away from it: hide it while the view already shows today.
  const tp = parts(today);
  const showsToday = view === 'day' ? cursor === today
    : view === 'week' ? cursor - cp.wd === today - tp.wd
      : view === 'year' ? cp.y === tp.y
        : cp.y === tp.y && cp.m === tp.m;
  const openDay = (d: number) => { setCursor(d); setView('day'); };
  const openWeek = (d: number) => { setCursor(d); setView('week'); };

  /* details */
  const open = (id: string, from?: HTMLElement | null) => {
    lastFocus.current = from ?? (document.activeElement as HTMLElement);
    setTip(null);
    setSelected(id);
  };
  const close = () => { setSelected(null); lastFocus.current?.focus?.(); };
  useEffect(() => { if (selected) closeBtn.current?.focus(); }, [selected]);
  // While the details panel is open, the calendar behind it stays still; scrolling moves the panel.
  useEffect(() => {
    if (!selected) return;
    const html = document.documentElement, prev = html.style.overflow;
    html.style.overflow = 'hidden';
    return () => { html.style.overflow = prev; };
  }, [selected]);
  useEffect(() => setTip(null), [view, cursor, selected]);

  /* keyboard */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      const typing = t.tagName === 'INPUT' || t.tagName === 'TEXTAREA';
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); search.current?.focus(); return; }
      if (e.key === 'Escape') { if (selected) close(); return; }
      if (typing || e.metaKey || e.ctrlKey || e.altKey || selected) return;
      const k = e.key.toLowerCase();
      if (k === 't') setCursor(today);
      else if (k === 'd') setView('day');
      else if (k === 'w') setView('week');
      else if (k === 'm') setView('month');
      else if (k === 'y') setView('year');
      else if (e.key === 'ArrowLeft' && !t.closest('[role=tablist],[role=radiogroup],.hcal-tl')) step(-1);
      else if (e.key === 'ArrowRight' && !t.closest('[role=tablist],[role=radiogroup],.hcal-tl')) step(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const ics = (items: Campaign[], name: string) => {
    download(name, toIcs(items), 'text/calendar');
    setToast(`Calendar file downloaded with ${plural(items.length, 'campaign')}. Open it to add the dates to Google Calendar or Outlook.`);
  };

  // On a country page, the filter lists and counts cover that country only.
  const mineAll = country ? CAMPAIGNS.filter((c) => codes.includes(c.country)) : CAMPAIGNS;
  const countryOpts = [{ code: '', name: 'All countries' },
    ...COUNTRIES.filter((ct) => CAMPAIGNS.some((c) => c.country === ct.code)).map((ct) => ({ code: ct.code, name: ct.name }))];
  // DIGIT MultiSelectDropdown searches and shows t(code): turn country codes and its own keys into words.
  const msT = (x: string) => (x === 'NO_RESULTS_FOUND' ? 'No results found' : COUNTRIES.find((c) => c.code === x)?.name ?? x);
  const sel = selected ? CAMPAIGNS.find((c) => c.id === selected) ?? null : null;
  const tipC = tip ? CAMPAIGNS.find((c) => c.id === tip.id) ?? null : null;
  const hover: Tip = {
    onTip: (id, e) => setTip({ id, x: e.clientX, y: e.clientY }),
    offTip: () => setTip(null),
  };

  return (
    <div className={`hcal${emb ? ' hcal--embedded' : ''}${filtersOpen ? ' is-filters' : ''}`}>
      {/* ---------------- header ---------------- */}
      {!emb && <header className="hcal-top">
        <a className="hcal-brand" href="#/view-old" aria-label="Health Campaign Calendar, home">
          <img src={LOGO} alt="DIGIT" className="hcal-digit" />
          <span className="hcal-brand-rule" aria-hidden />
          <span className="hcal-brand-name">Health Campaign Calendar</span>
        </a>
        <div className="hcal-search">
          <Ico name="search" size={18} />
          <input ref={search} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search campaigns, partners or boundaries" aria-label="Search campaigns, partners or boundaries" />
          {!q && <kbd aria-hidden>Ctrl K</kbd>}
        </div>
      </header>}

      {!emb && <Hero list={list} mapList={anyCountry} today={today} picked={countries.length === 1 ? countries[0] : null}
        onPick={(code) => setCountries(code && !(countries.length === 1 && countries[0] === code) ? [code] : [])} />}

      <div className="hcal-shell">
        {/* ---------------- sidebar ---------------- */}
        <aside className="hcal-side" aria-label="Filters">
          {back && <div className="hcal-side-back">{back}</div>}
          {emb && (
            <h2 className="hcal-filter-h">
              <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden><path fill="currentColor" d="M4.25 5.61C6.27 8.2 10 13 10 13v6c0 .55.45 1 1 1h2c.55 0 1-.45 1-1v-6s3.72-4.8 5.74-7.39A.998.998 0 0 0 18.95 4H5.04c-.83 0-1.3.95-.79 1.61z"/></svg>
              Filter
              {filtersOn > 0 && <button type="button" className="hcal-link hcal-filter-clear" onClick={clearAll}>Clear all</button>}
              <button type="button" className="hcal-filter-close" aria-label="Close filters" onClick={() => { setFiltersOpen(false); document.querySelector<HTMLElement>('.hcal-filter-toggle')?.focus(); }}>
                <Ico name="close" size={20} />
              </button>
            </h2>
          )}
          {!emb && <MiniMonth cursor={cursor} today={today} list={list} onPick={(d) => { setCursor(d); if (view === 'year') setView('day'); }} />}

          {emb ? (
            <>
              {onCountry && (country || allCountries) && (
                <section className="hcal-side-sec hcal-side-dd">
                  <h3 className="hcal-dd-label">Country</h3>
                  <div className="hcal-country-ms">
                    <MultiSelectDropdown options={countryOpts.slice(1)} optionsKey="name" chipsKey="name" isSearchable disablePortal
                      selected={countryOpts.filter((o) => codes.includes(o.code))} defaultLabel="All countries"
                      config={{ isDropdownWithChip: true, numberOfChips: 3, clearLabel: 'Clear All' }}
                      t={msT}
                      onSelect={(picked: [unknown, { code: string }][]) => {
                        const next = (picked ?? []).map((p) => p[1].code);
                        if (next.join(',') !== codes.join(',')) { sessionStorage.setItem('hcc-keep-focus', '1'); onCountry?.(next); }
                      }} />
                  </div>
                </section>
              )}
              <section className="hcal-side-sec hcal-side-dd">
                <h3 className="hcal-dd-label" id="hcal-dz-l">Disease</h3>
                <div className="hcal-chipset" role="group" aria-labelledby="hcal-dz-l">
                  <button type="button" className={`hcal-chk${!dz.length ? ' is-on' : ''}`} aria-pressed={!dz.length} onClick={() => setDz([])}>
                    <span className="hcal-chk-box" aria-hidden>{!dz.length && <Ico name="check" size={12} />}</span>
                    All diseases
                  </button>
                  {DISEASES.filter((d) => mineAll.some((c) => hasDisease(c, d.key))).map((d) => {
                    const on = dz.includes(d.key);
                    return (
                      <button key={d.key} type="button" className={`hcal-chk${on ? ' is-on' : ''}`} aria-pressed={on}
                        onClick={() => {
                          const next = on ? dz.filter((x) => x !== d.key) : [...dz, d.key];
                          setDz(next);
                          // Campaign types follow the diseases: drop types that no longer belong.
                          if (next.length) setKd(kd.filter((k) => mineAll.some((c) => diseasesOf(c).some((x) => next.includes(x)) && kindOf(c) === k)));
                        }}>
                        <span className="hcal-chk-box" aria-hidden>{on && <Ico name="check" size={12} />}</span>
                        <i className="hcal-chk-sw" style={{ background: d.colour }} aria-hidden />
                        {/* Name and count in one run of text, so a long name wraps like a sentence. */}
                        <span className="hcal-chk-t">{d.short} <span className="hcal-chk-n"><span aria-hidden>- </span>{plural(base.filter((c) => hasDisease(c, d.key)).length, 'campaign')}</span></span>
                      </button>
                    );
                  })}
                </div>
              </section>
              <section className="hcal-side-sec hcal-side-dd">
                <h3 className="hcal-dd-label" id="hcal-kd-l">Campaign Type</h3>
                <div className="hcal-country-ms hcal-type-ms">
                  {(() => {
                    const typeOpts = [...new Set(mineAll.filter((c) => !dz.length || diseasesOf(c).some((x) => dz.includes(x))).map(kindOf))].sort().map((k) => ({ code: k, name: k }));
                    return (
                      <MultiSelectDropdown key={dz.join(',')} options={typeOpts} optionsKey="name" chipsKey="name" isSearchable disablePortal
                        selected={typeOpts.filter((o) => kd.includes(o.code))} defaultLabel="All campaign types"
                        config={{ isDropdownWithChip: true, numberOfChips: 3, clearLabel: 'Clear All' }}
                        onSelect={(picked: [unknown, { code: string }][]) => setKd((picked ?? []).map((x) => x[1].code))}
                        t={msT} />
                    );
                  })()}
                </div>
              </section>
              <section className="hcal-side-sec hcal-side-dd">
                <MsFilter label="Organisation Running the Campaign" allLabel="All organisations" value={partners} onChange={setPartners}
                  options={PARTNERS.filter((p) => mineAll.some((c) => c.partner === p.id)).map((p) => ({ code: p.id, name: p.name }))} />
              </section>
              <section className="hcal-side-sec hcal-side-dd">
                <MsFilter label="Platform Used" allLabel="All platforms" value={sources} onChange={(v) => setSources(v as Source[])}
                  options={SOURCES.filter((src) => mineAll.some((c) => c.source === src)).map((src) => ({ code: src, name: sourceLabel(src) }))} />
              </section>
            </>
          ) : (
            <>
            <section className="hcal-side-sec">
            <div className="hcal-side-head">
              <h2>Partners</h2>
              {partners.length > 0 && <button type="button" className="hcal-link" onClick={() => setPartners([])}>Clear</button>}
            </div>
            {PARTNERS.filter((p) => mineAll.some((c) => c.partner === p.id)).map((p) => (
              <Check key={p.id} on={partners.includes(p.id)} onChange={() => setPartners(toggle(partners, p.id))} count={mineAll.filter((c) => c.partner === p.id).length}>
                <Logo id={p.id} size="sm" />
                <span className="hcal-ellipsis">{p.name}</span>
              </Check>
            ))}
            </section>

            <section className="hcal-side-sec">
            <div className="hcal-side-head">
              <h2>Campaign Platform</h2>
              {sources.length > 0 && <button type="button" className="hcal-link" onClick={() => setSources([])}>Clear</button>}
            </div>
            {SOURCES.filter((s) => mineAll.some((c) => c.source === s)).map((s) => (
              <Check key={s} on={sources.includes(s)} onChange={() => setSources(toggle(sources, s))} count={mineAll.filter((c) => c.source === s).length}>
                <i className={`hcal-dot hcal-dot--${SOURCE_CLASS[s]}`} aria-hidden />
                {sourceLabel(s)}
              </Check>
            ))}
            </section>

            </>
          )}

          {!emb && <section className="hcal-side-sec">
            <div className="hcal-side-head">
              <h2><label htmlFor="hcal-country">Country</label></h2>
              {countries.length > 0 && <button type="button" className="hcal-link" onClick={() => setCountries([])}>Clear</button>}
            </div>
            <div className="hcal-select">
              <select id="hcal-country" value={countries[0] ?? ''} onChange={(e) => setCountries(e.target.value ? [e.target.value] : [])}>
                <option value="">All countries ({CAMPAIGNS.length})</option>
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>{c.name} ({CAMPAIGNS.filter((x) => x.country === c.code).length})</option>
                ))}
              </select>
              <Ico name="chevD" size={18} />
            </div>
          </section>}

          <p className="hcal-note">Sample data for this prototype. Partner names and logos are from the DIGIT HCM partners page; campaigns and dates are made up.</p>
        </aside>

        {/* ---------------- main ---------------- */}
        <main className="hcal-main">
          {heading}
          {emb && (
            <button type="button" className="hcal-filter-toggle" aria-expanded={filtersOpen} onClick={() => setFiltersOpen(true)}>
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden><path fill="currentColor" d="M4.25 5.61C6.27 8.2 10 13 10 13v6c0 .55.45 1 1 1h2c.55 0 1-.45 1-1v-6s3.72-4.8 5.74-7.39A.998.998 0 0 0 18.95 4H5.04c-.83 0-1.3.95-.79 1.61z"/></svg>
              Filter{filtersOn > 0 ? ` (${filtersOn})` : ''}
            </button>
          )}
          <div className="hcal-panel">
          <div className="hcal-bar">
            <div className="hcal-bar-nav">
              {!emb && !showsToday && <button type="button" className="hcal-btn hcal-btn--ghost" onClick={(e) => { const bar = e.currentTarget.parentElement; setCursor(today); setTimeout(() => bar?.querySelector<HTMLElement>('[aria-label="Next"]')?.focus(), 0); }} title="Today (T)">Today</button>}
              {emb ? (
                <div className="hcal-pick">
                  <div className={`hcal-datebox is-${view}`}>
                    <h2 className="hcal-sr" aria-live="polite">{title}</h2>
                    <span className="hcal-datefield-label" id="hcal-datefield-l">Date</span>
                    <button type="button" className="hcal-datefield" aria-haspopup="dialog" aria-expanded={pickOpen} aria-controls="hcal-pick-pop" aria-labelledby="hcal-datefield-l hcal-datefield-v" onClick={() => setPickOpen(!pickOpen)}>
                      <span id="hcal-datefield-v">{fieldDate}</span>
                      <Ico name="calendar" size={20} />
                    </button>
                    {pickOpen && (
                      <div id="hcal-pick-pop" className="hcal-pick-pop" role="dialog" aria-label="Pick a date">
                        <DatePick mode={view === 'year' ? 'year' : view === 'month' ? 'month' : 'day'} cursor={cursor} today={today} list={list}
                          onPick={(d) => { setCursor(d); setPicked(view === 'day' || view === 'week' ? d : null); setPickOpen(false); document.querySelector<HTMLElement>('.hcal-datefield')?.focus(); }} />
                      </div>
                    )}
                  </div>
                  {!showsToday && (
                    <button type="button" className="hcal-nav-today" title="Back to today (T)"
                      onClick={() => { setCursor(today); setPicked(null); setTimeout(() => document.querySelector<HTMLElement>('.hcal-datefield')?.focus(), 0); }}>
                      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden><path fill="currentColor" d="M12.5 8c-2.65 0-5.05.99-6.9 2.6L2 7v9h9l-3.62-3.62c1.39-1.16 3.16-1.88 5.12-1.88 3.54 0 6.55 2.31 7.6 5.5l2.37-.78C21.08 11.03 17.15 8 12.5 8z" /></svg>
                      Back to today
                    </button>
                  )}
                </div>
              ) : (
                <>
                  <button type="button" className="hcal-icon" onClick={() => step(-1)} aria-label="Previous"><Ico name="chevL" /></button>
                  <button type="button" className="hcal-icon" onClick={() => step(1)} aria-label="Next"><Ico name="chevR" /></button>
                  <h2 className="hcal-title" aria-live="polite">{title}</h2>
                </>
              )}
            </div>
            {emb ? (
              <div className="hcal-viewtoggle" role="radiogroup" aria-label="View">
                <Toggle name="hcal-view" options={VIEWS.map((v) => ({ code: v.key, name: v.label }))} optionsKey="name" selectedOption={view}
                  onSelect={(k: string) => setView(k as typeof view)} />
              </div>
            ) : (
            <div className="hcal-seg" role="radiogroup" aria-label="View">
                {VIEWS.map((v) => (
                  <button key={v.key} type="button" role="radio" aria-checked={view === v.key} className={view === v.key ? 'is-on' : ''} onClick={() => setView(v.key)} title={`${v.label} (${v.key2})`}>
                    {v.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {!emb && <div className="hcal-diseases" role="group" aria-label="Disease">
            {(['all', ...DISEASES.filter((d) => !emb || mineAll.some((c) => hasDisease(c, d.key))).map((d) => d.key)] as (DiseaseKey | 'all')[]).map((k) => {
              const d = k === 'all' ? null : diseaseOf(k);
              const n = k === 'all' ? base.length : base.filter((c) => hasDisease(c, k)).length;
              return (
                <button key={k} type="button" aria-pressed={tab === k} className={`hcal-pill${tab === k ? ' is-on' : ''}`}
                  style={{ '--c': d?.colour ?? '#0B4B66', '--t': d?.tint ?? '#E7F0F4' } as CSSProperties} onClick={() => setTab(k)}>
                  <DiseaseIcon k={k} size={16} />
                  {d ? d.short : 'All'}
                  <span className="hcal-pill-n">- {plural(n, 'campaign')}</span>
                </button>
              );
            })}
            {filtersOn > 0 && <button type="button" className="hcal-link hcal-clear" onClick={clearAll}>Clear all filters</button>}
          </div>}

          <div className="hcal-view">
            {list.length === 0 ? (
              <div className="hcal-empty">
                <h2>No campaigns match</h2>
                <p>Try another disease or partner, or clear the filters.</p>
                <button type="button" className="hcal-btn hcal-btn--primary" onClick={clearAll}>Clear Filters</button>
              </div>
            ) : view === 'week' ? (
              <WeekView cursor={cursor} today={today} list={list} onOpen={open} picked={picked} />
            ) : view === 'month' ? (
              <MonthView cursor={cursor} today={today} list={list} onOpen={open} onDay={openDay} onWeek={openWeek} picked={picked} {...hover} />
            ) : view === 'year' ? (
              <YearView year={cp.y} today={today} list={list} onDay={openDay} />
            ) : view === 'day' ? (
              <DayView day={cursor} today={today} list={list} onOpen={open} onDay={setCursor} />
            ) : (
              <TimelineView from={mk(cp.y, cp.m, 1)} today={today} list={list} onOpen={open} {...hover} />
            )}
          </div>
          </div>
        </main>
      </div>

      {tip && tipC && <HoverCard c={tipC} x={tip.x} y={tip.y} today={today} />}
      {sel && <div className="hcal-scrim" onClick={close} aria-hidden />}
      {sel && <Details key={sel.id} c={sel} today={today} closeRef={closeBtn} onClose={close} onToast={setToast} onIcs={() => ics([sel], `${sel.code}.ics`)} />}
      {toast && <div className="hcal-toast" role="status">{toast}</div>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Hero with the dotted map                                            */
/* ------------------------------------------------------------------ */

// Map fills: lighter versions of the disease colours.
export const MAP_COLOUR: Record<DiseaseKey, string> = { polio: '#5aa9e6', measles: '#e77bb6', malaria: '#3fb58e', ntd: '#9b82db', vita: '#eab04f', };

function Hero({ list, mapList, today, picked, onPick }: {
  list: Campaign[]; mapList: Campaign[]; today: number; picked: string | null; onPick: (code: string | null) => void;
}) {
  const [hover, setHover] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const withData = COUNTRIES.filter((ct) => CAMPAIGNS.some((c) => c.country === ct.code));
  const live = runningOn(list, today);
  const mapLive = runningOn(mapList, today);
  // One colour per country: the campaign running today, or else the next one, or else the latest.
  const info = new Map<string, CountryInfo>();
  for (const ct of withData) {
    const mine = mapList.filter((c) => c.country === ct.code);
    if (!mine.length) continue;
    const now = mapLive.find((c) => c.country === ct.code);
    const next = [...mine].filter((c) => span(c).end >= today).sort((x, y) => span(x).start - span(y).start)[0];
    const lastOne = [...mine].sort((x, y) => span(y).end - span(x).end)[0];
    info.set(ct.code, { colour: MAP_COLOUR[(now ?? next ?? lastOne).disease], live: !!now });
  }
  const shown = new Set([...info.values()].map((v) => v.colour));
  const stats: [number, string][] = [
    [list.length, 'campaigns'],
    [new Set(list.map((c) => c.country)).size, 'countries'],
    [new Set(list.map((c) => c.partner)).size, 'partners'],
    [live.length, 'running today'],
  ];
  const term = q.trim().toLowerCase();
  const found = term ? withData.filter((ct) => ct.name.toLowerCase().includes(term)).slice(0, 6) : [];
  const count = (code: string) => mapList.filter((c) => c.country === code).length;
  const choose = (code: string) => { onPick(code); setQ(''); setHover(null); };
  return (
    <section className="hcal-hero" aria-labelledby="hcal-hero-h">
      <div className="hcal-hero-text">
        <p className="hcal-eyebrow">Health Campaign Calendar</p>
        <h1 id="hcal-hero-h">Every health campaign, in one calendar</h1>
        <p className="hcal-hero-sub">See which partners run which campaigns, where and when. Open to everyone, no sign-in needed.</p>
        <dl className="hcal-hero-stats">
          {stats.map(([n, l]) => (
            <div key={l} className={l === 'running today' ? 'is-live' : ''}><dt>{l}</dt><dd>{l === 'running today' && <i aria-hidden />}{n}</dd></div>
          ))}
        </dl>

      </div>

      <div className="hcal-hero-map">
        <Globe countries={withData} info={info} picked={picked} hover={hover} onHover={setHover} onPick={(c) => onPick(c)}
          tip={(code) => {
            const ct = withData.find((c) => c.code === code)!;
            const fl2 = mapList.filter((c) => c.country === code);
            const ks = [...fl2.reduce((m, c) => m.set(kindOf(c), { n: (m.get(kindOf(c))?.n ?? 0) + 1, d: c.disease }), new Map<string, { n: number; d: DiseaseKey }>())];
            return (
              <>
                <strong>{ct.name}</strong>
                <span>{fl2.length === 0 ? 'No campaigns with these filters' : `${plural(fl2.length, 'campaign')}${mapLive.some((c) => c.country === code) ? ' · running today' : ''}`}</span>
                {ks.slice(0, 4).map(([k, v]) => <em key={k} style={{ '--c': MAP_COLOUR[v.d] } as CSSProperties}>{k}{v.n > 1 && <b>×{v.n}</b>}</em>)}
                {ks.length > 4 && <em className="more">and {plural(ks.length - 4, 'more kind')}</em>}
              </>
            );
          }} />
        <ul className="hcal-map-key" aria-label="Map colours">
          {DISEASES.filter((d) => shown.has(MAP_COLOUR[d.key])).map((d) => <li key={d.key}><i style={{ background: MAP_COLOUR[d.key] }} aria-hidden />{d.short}</li>)}
          <li><i className="live" aria-hidden />Running today</li>
        </ul>
        <p className="hcal-map-note">Each country shows the campaign running today, or its next one.</p>

        <div className="hcal-find">
          <label htmlFor="hcal-find-in">Find a country</label>
          <div className="hcal-find-box">
            <Ico name="search" size={16} />
            <input id="hcal-find-in" type="search" value={q} autoComplete="off" placeholder={`Search ${withData.length} countries`}
              aria-describedby="hcal-find-n" onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && found[0]) choose(found[0].code); if (e.key === 'Escape') setQ(''); }} />
          </div>
          <p id="hcal-find-n" className="hcal-sr" aria-live="polite">{term ? (found.length ? `${plural(found.length, 'country', 'countries')} found` : 'No country found') : ''}</p>
          {term && (
            found.length ? (
              <ul className="hcal-find-list" aria-label="Countries found">
                {found.map((ct) => (
                  <li key={ct.code}>
                    <button type="button" onClick={() => choose(ct.code)} onMouseEnter={() => setHover(ct.code)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(ct.code)} onBlur={() => setHover(null)}>
                      <i style={{ background: info.get(ct.code)?.colour ?? '#c9d3d9' }} aria-hidden />
                      <span>{ct.name}</span>
                      <em>{plural(count(ct.code), 'campaign')}</em>
                    </button>
                  </li>
                ))}
              </ul>
            ) : <p className="hcal-find-none">No country matches “{q.trim()}”.</p>
          )}
          {picked && (
            <p className="hcal-find-on">
              Showing <strong>{countryOf(picked).name}</strong>
              <button type="button" onClick={() => onPick(null)}>Show all countries</button>
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Mini month (sidebar)                                                */
/* ------------------------------------------------------------------ */

/* Date picker in the title dropdown (Material-style): the grid follows the view.
   Day / Week → days, Month → months, Year → years. The header label opens the year grid. */
type Layer = 'days' | 'months' | 'years';
function DatePick({ mode, cursor, today, list, onPick }: { mode: 'day' | 'month' | 'year'; cursor: number; today: number; list: Campaign[]; onPick: (d: number) => void }) {
  const c = parts(cursor), t = parts(today);
  const [layer, setLayer] = useState<Layer>(mode === 'year' ? 'years' : mode === 'month' ? 'months' : 'days');
  const [y, setY] = useState(c.y);
  const [m, setM] = useState(c.m);
  const [y0, setY0] = useState(c.y - 4);
  const busyMonth = (yy: number, mm: number) => { const a = mk(yy, mm, 1), b = mk(yy, mm + 1, 1) - 1; return list.some((x) => roundsIn(x).some((r) => r.s <= b && r.e >= a)); };
  const busyYear = (yy: number) => { const a = mk(yy, 0, 1), b = mk(yy + 1, 0, 1) - 1; return list.some((x) => roundsIn(x).some((r) => r.s <= b && r.e >= a)); };
  const label = layer === 'days' ? `${MONTHS[m]} ${y}` : layer === 'months' ? `${y}` : `${y0}–${y0 + 11}`;
  const move = (dir: 1 | -1) => {
    if (layer === 'days') { const n = m + dir; setM((n + 12) % 12); if (n < 0 || n > 11) setY(y + dir); }
    else if (layer === 'months') setY(y + dir);
    else setY0(y0 + dir * 12);
  };
  const unit = layer === 'days' ? 'month' : layer === 'months' ? 'year' : '12 years';
  const first = mk(y, m, 1), start = first - parts(first).wd;
  const busy = new Set<number>();
  if (layer === 'days') for (const x of list) for (const r of roundsIn(x)) for (let d = Math.max(r.s, start); d <= Math.min(r.e, start + 41); d++) busy.add(d);
  return (
    <div className="hcal-dp">
      <div className="hcal-dp-head">
        <button type="button" className="hcal-dp-arrow" aria-label={`Previous ${unit}`} onClick={() => move(-1)}><Ico name="chevL" size={20} /></button>
        <button type="button" className="hcal-dp-label" aria-expanded={layer === 'years'} onClick={() => setLayer(layer === 'years' ? (mode === 'year' ? 'years' : mode === 'month' ? 'months' : 'days') : 'years')}>
          {label}<Ico name="chevD" size={18} />
        </button>
        <button type="button" className="hcal-dp-arrow" aria-label={`Next ${unit}`} onClick={() => move(1)}><Ico name="chevR" size={20} /></button>
      </div>
      {layer === 'days' && (
        <div className="hcal-dp-days">
          {WEEKDAYS.map((w) => <span key={w} className="hcal-dp-wd" aria-hidden>{w.slice(0, 2)}</span>)}
          {Array.from({ length: 42 }, (_, i) => start + i).map((d) => {
            const p = parts(d);
            if (p.m !== m) return <span key={d} aria-hidden />;
            return (
              <button key={d} type="button" className={`hcal-dp-cell${d === today ? ' is-today' : ''}${d === cursor ? ' is-sel' : ''}`}
                aria-label={`${p.d} ${MONTHS[p.m]} ${p.y}${busy.has(d) ? ', has campaigns' : ''}`} aria-current={d === cursor ? 'date' : undefined} onClick={() => onPick(d)}>
                {p.d}{busy.has(d) && <i aria-hidden />}
              </button>
            );
          })}
        </div>
      )}
      {layer === 'months' && (
        <div className="hcal-dp-grid">
          {MONTHS.map((name, mm) => {
            const sel = y === c.y && mm === c.m, now = y === t.y && mm === t.m, b = busyMonth(y, mm);
            return (
              <button key={name} type="button" className={`hcal-dp-cell${now ? ' is-today' : ''}${sel ? ' is-sel' : ''}`} aria-current={sel ? 'date' : undefined}
                aria-label={`${name} ${y}${b ? ', has campaigns' : ''}`}
                onClick={() => { if (mode === 'month') onPick(mk(y, mm, 1)); else { setM(mm); setLayer('days'); } }}>
                {name.slice(0, 3)}{b && <i aria-hidden />}
              </button>
            );
          })}
        </div>
      )}
      {layer === 'years' && (
        <div className="hcal-dp-grid">
          {Array.from({ length: 12 }, (_, i) => y0 + i).map((yy) => {
            const b = busyYear(yy);
            return (
              <button key={yy} type="button" className={`hcal-dp-cell${yy === t.y ? ' is-today' : ''}${yy === c.y ? ' is-sel' : ''}`} aria-current={yy === c.y ? 'date' : undefined}
                aria-label={`${yy}${b ? ', has campaigns' : ''}`}
                onClick={() => { if (mode === 'year') onPick(mk(yy, c.m, 1)); else { setY(yy); setLayer('months'); } }}>
                {yy}{b && <i aria-hidden />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function MiniMonth({ cursor, today, list, onPick }: { cursor: number; today: number; list: Campaign[]; onPick: (d: number) => void }) {
  const c = parts(cursor);
  const [shown, setShown] = useState({ y: c.y, m: c.m });
  useEffect(() => setShown({ y: c.y, m: c.m }), [c.y, c.m]);
  const first = mk(shown.y, shown.m, 1);
  const start = first - parts(first).wd;
  const days = Array.from({ length: 42 }, (_, i) => start + i);
  const busy = new Set<number>();
  for (const x of list) for (const r of roundsIn(x)) for (let d = Math.max(r.s, start); d <= Math.min(r.e, start + 41); d++) busy.add(d);
  return (
    <div className="hcal-mini">
      <div className="hcal-mini-head">
        <span>{MONTHS[shown.m]} {shown.y}</span>
        <button type="button" className="hcal-icon hcal-icon--sm" aria-label="Previous month" onClick={() => setShown(shown.m === 0 ? { y: shown.y - 1, m: 11 } : { y: shown.y, m: shown.m - 1 })}><Ico name="chevL" size={16} /></button>
        <button type="button" className="hcal-icon hcal-icon--sm" aria-label="Next month" onClick={() => setShown(shown.m === 11 ? { y: shown.y + 1, m: 0 } : { y: shown.y, m: shown.m + 1 })}><Ico name="chevR" size={16} /></button>
      </div>
      <div className="hcal-mini-grid">
        {WEEKDAYS.map((w) => <span key={w} className="hcal-mini-wd" aria-hidden>{w[0]}</span>)}
        {days.map((d) => {
          const p = parts(d);
          return (
            <button key={d} type="button"
              className={`hcal-mini-day${p.m !== shown.m ? ' is-out' : ''}${d === today ? ' is-today' : ''}${d === cursor ? ' is-sel' : ''}`}
              onClick={() => onPick(d)} aria-label={`${p.d} ${MONTHS[p.m]} ${p.y}${busy.has(d) ? ', has campaigns' : ''}`} aria-current={d === cursor ? 'date' : undefined}>
              {p.d}
              {busy.has(d) && <i aria-hidden />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Month view                                                          */
/* ------------------------------------------------------------------ */

type Tip = { onTip: (id: string, e: { clientX: number; clientY: number }) => void; offTip: () => void };

const WD3 = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const dayLabel = (n: number, withMonth = true) => { const p = parts(n); return `${WD3[p.wd]} ${p.d}${withMonth ? ` ${MONTHS[p.m].slice(0, 3)}` : ''}`; };
const stepWord = (c: Campaign) => (c.source === 'HCM Console' ? 'Cycle' : 'Round');

const weekTitle = (d: number) => {
  const ws = d - parts(d).wd, we = ws + 6, a = parts(ws), b = parts(we);
  return a.m === b.m ? `${a.d}–${b.d} ${MONTHS[b.m]} ${b.y}` : `${a.d} ${MONTHS[a.m].slice(0, 3)} – ${b.d} ${MONTHS[b.m].slice(0, 3)} ${b.y}`;
};

function WeekView({ cursor, today, list, onOpen, picked }: {
  cursor: number; today: number; list: Campaign[]; onOpen: (id: string, el?: HTMLElement | null) => void; picked?: number | null;
}) {
  const ws = cursor - parts(cursor).wd;
  useEffect(() => {
    if (picked == null) return;
    document.querySelector(`.hcal-wd-row[data-day="${picked}"]`)?.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [picked]);
  return (
    <div className="hcal-wd">
      {Array.from({ length: 7 }, (_, i) => {
        const day = ws + i, p = parts(day);
        const items: { c: Campaign; r: number; s: number; e: number }[] = [];
        for (const x of list)
          roundsIn(x).forEach((r, k) => { if (r.s <= day && day <= r.e) items.push({ c: x, r: k, s: r.s, e: r.e }); });
        items.sort((a, b) => a.s - b.s || a.c.name.localeCompare(b.c.name));
        const id = `hcal-wd-${day}`;
        return (
          <section key={day} data-day={day} className={`hcal-wd-row${day === today ? ' is-today' : ''}${day === picked ? ' is-picked' : ''}${p.wd >= 5 ? ' is-wkend' : ''}`} aria-labelledby={id}>
            <h2 id={id} className="hcal-wd-date" aria-label={`${WEEKDAYS_LONG[p.wd]} ${p.d} ${MONTHS[p.m]}${day === today ? ', today' : ''}, ${plural(items.length, 'campaign')}`}>
              <span className="hcal-wd-wd">{WD3[p.wd]}</span>
              <span className="hcal-wd-num">{p.d}</span>
              <span className="hcal-wd-mon">{MONTHS[p.m].slice(0, 3)}</span>
            </h2>
            {items.length === 0 ? (
              <p className="hcal-wd-empty">No campaigns</p>
            ) : (
              <ul className="hcal-wd-list">
                {items.map((it) => {
                  const len = it.e - it.s + 1, nth = day - it.s + 1;
                  const where = it.s === it.e ? 'One day' : day === it.s ? 'Starts today' : day === it.e ? 'Ends today' : `Day ${nth} of ${len}`;
                  const tone = toneOf(it.c, day, it.e, today);
                  const step = it.c.rounds.length > 1 ? ` · ${stepWord(it.c)} ${it.r + 1}` : '';
                  const meta = `${countryOf(it.c.country).name} · ${where}${step}`;
                  return (
                    <li key={`${it.c.id}-${it.r}`}>
                      <ItemCard c={it.c} title={kindOf(it.c)} meta={meta} tone={tone} onOpen={onOpen}
                        label={`${kindOf(it.c)}, ${partnerOf(it.c.partner).name}, ${meta}, ${TONE_WORD[tone]}`} />
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}

const LANES = 3; // cards stacked per week before "+N more"

function MonthView({ cursor, today, list, onOpen, onDay, onWeek, onTip, offTip, picked }: Tip & {
  cursor: number; today: number; list: Campaign[]; onOpen: (id: string, el?: HTMLElement | null) => void; onDay: (d: number) => void; onWeek: (d: number) => void; picked?: number | null;
}) {
  const c = parts(cursor);
  const first = mk(c.y, c.m, 1);
  const last = mk(c.y, c.m + 1, 0);
  const start = first - parts(first).wd;
  const weeks = Math.ceil((last - start + 1) / 7);
  const rounds = list.flatMap((x) => roundsIn(x).map((r, i) => ({ c: x, r: i, s: r.s, e: r.e })));

  return (
    <div className="hcal-mg" aria-label={`${MONTHS[c.m]} ${c.y}`} role="region">
      <div className="hcal-mg-head" aria-hidden><span>Week</span>{WEEKDAYS_LONG.map((w) => <span key={w}>{w.slice(0, 3)}</span>)}</div>
      {Array.from({ length: weeks }, (_, w) => {
        const ws = start + w * 7, we = ws + 6;
        // Only days of this month count; each campaign becomes one card across the days it runs this week.
        const from = Math.max(ws, first), to = Math.min(we, last);
        const segs = rounds
          .filter((x) => x.e >= from && x.s <= to)
          .map((x) => ({ ...x, a: Math.max(x.s, from), b: Math.min(x.e, to) }))
          .sort((x, y) => x.a - y.a || (y.b - y.a) - (x.b - x.a) || x.c.name.localeCompare(y.c.name));
        // Stack the cards in rows so they never overlap.
        const lanes: number[] = [];
        const placed = segs.map((sg) => {
          let l = lanes.findIndex((end) => end < sg.a);
          if (l === -1) { l = lanes.length; lanes.push(sg.b); } else lanes[l] = sg.b;
          return { ...sg, lane: l };
        });
        const shown = placed.filter((sg) => sg.lane < LANES);
        const hiddenOn = (d: number) => placed.filter((sg) => sg.lane >= LANES && sg.a <= d && d <= sg.b).length;
        const wkLabel = `${dayLabel(ws)} to ${dayLabel(we)}`;
        return (
          <div className="hcal-mg-week" role="group" aria-label={`Week of ${wkLabel}`} key={ws}>
            <div className="hcal-mg-wkcell">
              <button type="button" className="hcal-mg-wk" onClick={() => onWeek(ws)} aria-label={`Open the week of ${wkLabel}`}>
                <strong>{parts(ws).d}–{parts(we).d}</strong>
                <span>{parts(ws).m === parts(we).m ? MONTHS[parts(we).m].slice(0, 3) : `${MONTHS[parts(ws).m].slice(0, 3)}–${MONTHS[parts(we).m].slice(0, 3)}`}</span>
              </button>
            </div>
            <div className="hcal-mg-days" style={{ gridTemplateRows: `40px repeat(${Math.min(LANES, lanes.length) + (placed.some((sg) => sg.lane >= LANES) ? 1 : 0)}, auto) 1fr` }}>
              {Array.from({ length: 7 }, (_, i) => {
                const d = ws + i, p = parts(d);
                const out = p.m !== c.m;
                return (
                  <div key={d} className={`hcal-mg-cell${out ? ' is-out' : ''}${d === today ? ' is-today' : ''}${d === picked ? ' is-picked' : ''}${p.wd >= 5 ? ' is-wkend' : ''}`} style={{ gridColumn: i + 1 }}>
                    <button type="button" className="hcal-mg-num" onClick={() => onDay(d)} aria-label={`${WEEKDAYS_LONG[p.wd]} ${p.d} ${MONTHS[p.m]}${d === today ? ', today' : ''}`}>
                      {p.d === 1 ? `${p.d} ${MONTHS[p.m].slice(0, 3)}` : p.d}
                    </button>
                  </div>
                );
              })}
              {shown.map((sg) => {
                const dz = diseaseOf(sg.c.disease);
                const st = statusOf(sg.c, today);
                const done = sg.e < today;
                const days = sg.b - sg.a + 1;
                return (
                  <button key={`${sg.c.id}-${sg.r}`} type="button"
                    className={`hcal-sp${done ? ' is-done' : ''}${days === 1 ? ' is-short' : ''}`}
                    style={{ '--c': dz.colour, '--t': dz.tint, gridColumn: `${sg.a - ws + 1} / ${sg.b - ws + 2}`, gridRow: sg.lane + 2 } as CSSProperties}
                    onClick={(e) => onOpen(sg.c.id, e.currentTarget)}
                    onMouseEnter={(e) => onTip(sg.c.id, e)} onMouseMove={(e) => onTip(sg.c.id, e)} onMouseLeave={offTip}
                    aria-label={`${kindOf(sg.c)}, ${countryOf(sg.c.country).name}, ${partnerOf(sg.c.partner).name}, ${fmtRange(sg.s, sg.e)}, ${done ? 'done' : st.toLowerCase()}`}>
                    <span className="hcal-sp-text">
                      <strong>{kindOf(sg.c)}</strong>
                      <span>{countryOf(sg.c.country).name}</span>
                    </span>
                    {days > 1 && <Logo id={sg.c.partner} size="sm" />}
                  </button>
                );
              })}
              {Array.from({ length: 7 }, (_, i) => {
                const n = hiddenOn(ws + i);
                return n > 0 ? (
                  <button key={`more-${i}`} type="button" className="hcal-mg-more" style={{ gridColumn: i + 1, gridRow: LANES + 2 }}
                    onClick={() => onWeek(ws + i)} aria-label={`${plural(n, 'more campaign')} on ${dayLabel(ws + i)}, open the week`}>
                    +{n} more
                  </button>
                ) : null;
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Year view                                                           */
/* ------------------------------------------------------------------ */

function YearView({ year, today, list, onDay }: { year: number; today: number; list: Campaign[]; onDay: (d: number) => void }) {
  const counts = new Map<number, number>();
  for (const c of list) for (const r of roundsIn(c)) for (let d = r.s; d <= r.e; d++) counts.set(d, (counts.get(d) ?? 0) + 1);
  const level = (n: number) => (n === 0 ? 0 : n === 1 ? 1 : n === 2 ? 2 : n <= 4 ? 3 : 4);
  return (
    <div className="hcal-year">
      <div className="hcal-heat-key is-top" aria-hidden>
        Fewer <i className="l1" /><i className="l2" /><i className="l3" /><i className="l4" /> More campaigns running
      </div>
      <div className="hcal-year-grid">
        {MONTHS.map((name, m) => {
          const first = mk(year, m, 1), last = mk(year, m + 1, 0);
          const start = first - parts(first).wd;
          const inMonth = list.filter((c) => roundsIn(c).some((r) => r.s <= last && r.e >= first)).length;
          const outside = last < DATA_START || first > DATA_END;
          return (
            <div key={m} className={`hcal-ym${outside ? ' is-off' : ''}`}>
              <div className="hcal-ym-head">
                <h2>{name}</h2>
                <span>{outside ? 'No data' : plural(inMonth, 'campaign')}</span>
              </div>
              <div className="hcal-ym-grid">
                {WEEKDAYS.map((w) => <span key={w} className="hcal-ym-wd" aria-hidden>{w[0]}</span>)}
                {Array.from({ length: Math.ceil((last - start + 1) / 7) * 7 }, (_, i) => {
                  const d = start + i;
                  if (d < first || d > last) return <span key={d} />;
                  const n = counts.get(d) ?? 0;
                  return (
                    <button key={d} type="button" className={`hcal-ym-day l${level(n)}${d === today ? ' is-today' : ''}`} onClick={() => onDay(d)}
                      aria-label={`${parts(d).d} ${name}: ${n ? plural(n, 'campaign') : 'no campaigns'}`} title={n ? plural(n, 'campaign') : undefined}>
                      {parts(d).d}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Day view                                                            */
/* ------------------------------------------------------------------ */

function DayView({ day, today, list, onOpen, onDay }: { day: number; today: number; list: Campaign[]; onOpen: (id: string, el?: HTMLElement | null) => void; onDay: (d: number) => void }) {
  const running = runningOn(list, day);
  const groups = COUNTRIES.map((ct) => ({ ct, items: running.filter((c) => c.country === ct.code) })).filter((g) => g.items.length);
  const nextAny = list.flatMap((c) => roundsIn(c).map((r) => r.s)).filter((s) => s > day).sort((a, b) => a - b)[0];

  return (
    <div className="hcal-day">
      <section>
        <h2 className="hcal-day-h">{(() => { const p = parts(day); return `${day === today ? 'Today, ' : ''}${WEEKDAYS_LONG[p.wd]}, ${p.d} ${MONTHS[p.m]} ${p.y}`; })()} <span aria-label={`${running.length} ${running.length === 1 ? 'campaign' : 'campaigns'}`}>{running.length}</span></h2>
        {running.length === 0 ? (
          <div className="hcal-day-empty">
            <p>No campaigns are running on this day.</p>
            {nextAny != null && <p>The next campaign is on <button type="button" className="hcal-link hcal-next-link" onClick={() => onDay(nextAny)}>{fmt(nextAny)}</button>.</p>}
          </div>
        ) : (
          <ul className="hcal-day-list">
            {groups.flatMap(({ ct, items }) => items.map((c) => {
              const rs = roundsIn(c);
              const i = rs.findIndex((r) => r.s <= day && day <= r.e);
              const r = rs[i];
              const where = r.s === r.e ? 'One day' : day === r.s ? 'Starts today' : day === r.e ? 'Ends today' : `Day ${day - r.s + 1} of ${r.e - r.s + 1}`;
              const step = c.rounds.length > 1 ? ` · ${stepWord(c)} ${i + 1}` : '';
              const meta = `${ct.name} · ${where}${step}`;
              const tone = toneOf(c, day, r.e, today);
              return (
                <li key={c.id}>
                  <ItemCard c={c} title={kindOf(c)} meta={meta} tone={tone} onOpen={onOpen}
                    label={`${kindOf(c)}, ${partnerOf(c.partner).name}, ${meta}, ${TONE_WORD[tone]}`} />
                </li>
              );
            }))}
          </ul>
        )}
      </section>
    </div>
  );
}

type Tone = 'done' | 'planned' | 'live' | 'confirmed';
const TONE_WORD: Record<Tone, string> = { done: 'Done', planned: 'Planned', live: 'Ongoing', confirmed: 'Confirmed' };
const toneOf = (c: Campaign, day: number, roundEnd: number, today: number): Tone =>
  roundEnd < today ? 'done' : statusOf(c, today) === 'Planned' ? 'planned' : day === today ? 'live' : 'confirmed';

/* One card for Day and Week: logo + status, then the name, then one plain line. */
function ItemCard({ c, title, meta, tone, label, onOpen }: { c: Campaign; title: string; meta: string; tone: Tone; label: string; onOpen: (id: string, el?: HTMLElement | null) => void }) {
  const d = diseaseOf(c.disease);
  return (
    <button type="button" className="hcal-ic" style={{ '--c': d.colour, '--t': d.tint } as CSSProperties} onClick={(e) => onOpen(c.id, e.currentTarget)} aria-label={label}>
      <span className="hcal-ic-top">
        <Logo id={c.partner} size="sm" />
        <span className={`hcal-mcard-st is-${tone}`}>{tone === 'live' && <i aria-hidden />}{TONE_WORD[tone]}</span>
      </span>
      <strong className="hcal-ic-title">{title}</strong>
      <span className="hcal-ic-meta">{meta}</span>
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Timeline view                                                       */
/* ------------------------------------------------------------------ */

const TL_PX = 7;
const TL_LEFT = 300;
function TimelineView({ from, today, list, onOpen, onTip, offTip }: Tip & { from: number; today: number; list: Campaign[]; onOpen: (id: string, el?: HTMLElement | null) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const width = (DATA_END - DATA_START + 1) * TL_PX;
  const x = (d: number) => (d - DATA_START) * TL_PX;
  useEffect(() => {
    box.current?.scrollTo({ left: Math.max(0, (from - DATA_START) * TL_PX - 8), behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [from]);
  const months: { x: number; w: number; label: string }[] = [];
  for (let d = DATA_START; d <= DATA_END;) {
    const p = parts(d);
    const next = mk(p.y, p.m + 1, 1);
    months.push({ x: x(d), w: (next - d) * TL_PX, label: `${MONTHS[p.m].slice(0, 3)}${p.m === 0 || d === DATA_START ? ` ${p.y}` : ''}` });
    d = next;
  }
  const groups = COUNTRIES.map((ct) => ({ ct, items: list.filter((c) => c.country === ct.code).sort((a, b) => span(a).start - span(b).start) })).filter((g) => g.items.length);
  return (
    <div className="hcal-tl" ref={box} style={{ '--left': `${TL_LEFT}px` } as CSSProperties} tabIndex={0} role="region" aria-label="Timeline">
      <div className="hcal-tl-canvas" style={{ width: TL_LEFT + width }}>
        <div className="hcal-tl-head">
          <div className="hcal-tl-left">Campaign</div>
          <div className="hcal-tl-scale" style={{ width }}>
            {months.map((m) => <span key={m.x} style={{ left: m.x, width: m.w }}>{m.label}</span>)}
          </div>
        </div>
        <div className="hcal-tl-lines" style={{ left: TL_LEFT, width }} aria-hidden>
          {months.map((m) => <span key={m.x} style={{ left: m.x }} />)}
          <span className="hcal-tl-today" style={{ left: x(today) }} />
        </div>
        {groups.map(({ ct, items }) => (
          <div key={ct.code}>
            <div className="hcal-tl-group"><div className="hcal-tl-left">{ct.name} <span>{items.length}</span></div></div>
            {items.map((c) => {
              const d = diseaseOf(c.disease);
              const st = statusOf(c, today);
              return (
                <div key={c.id} className="hcal-tl-row" style={{ '--c': d.colour, '--t': d.tint } as CSSProperties}>
                  <button type="button" className="hcal-tl-left hcal-tl-name" onClick={(e) => onOpen(c.id, e.currentTarget)}>
                    <Logo id={c.partner} size="sm" />
                    <span className="hcal-ellipsis">{kindOf(c)}</span>
                  </button>
                  <div className="hcal-tl-track" style={{ width }}>
                    {roundsIn(c).map((r, i) => (
                      <button key={i} type="button" className={`hcal-tl-bar hcal-ev--${st.toLowerCase()}`} style={{ left: x(r.s), width: Math.max(8, (r.e - r.s + 1) * TL_PX) }}
                        onClick={(e) => onOpen(c.id, e.currentTarget)} onMouseEnter={(e) => onTip(c.id, e)} onMouseMove={(e) => onTip(c.id, e)} onMouseLeave={offTip}
                        aria-label={`${kindOf(c)}${c.rounds.length > 1 ? `, round ${i + 1}` : ''}, ${fmtRange(r.s, r.e)}`}>
                        {c.rounds.length > 1 && (r.e - r.s + 1) * TL_PX >= 24 ? `R${i + 1}` : ''}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Hover card and details                                              */
/* ------------------------------------------------------------------ */

function HoverCard({ c, x, y, today }: { c: Campaign; x: number; y: number; today: number }) {
  const d = diseaseOf(c.disease);
  const sp = span(c);
  const W = 290;
  const left = Math.min(window.innerWidth - W - 12, Math.max(12, x - W / 2));
  const below = y + 220 < window.innerHeight;
  const when = sp.end < today ? 'Finished' : sp.start <= today ? 'Ongoing' : `Starts in ${plural(sp.start - today, 'day')}`;
  return (
    <div className="hcal-hover" role="tooltip" style={{ left, width: W, top: below ? y + 16 : undefined, bottom: below ? undefined : window.innerHeight - y + 16, '--c': d.colour } as CSSProperties}>
      <div className="hcal-hover-top"><Logo id={c.partner} size="md" /><span className="hcal-hover-when">{when}</span></div>
      <strong>{kindOf(c)}</strong>
      <span>{diseasesOf(c).map((x) => diseaseOf(x).short).join(', ')}{c.intervention ? ` · ${c.intervention}` : ''}</span>
      <span>{fmtRange(sp.start, sp.end)}{c.rounds.length > 1 ? ` · ${c.rounds.length} rounds` : ''}</span>
      <span className="hcal-muted">{countryOf(c.country).name}</span>
      <SourceTag s={c.source} />
    </div>
  );
}

const whenText = (s: number, e: number, today: number) => (e < today ? 'Done' : s <= today ? 'Ongoing' : `In ${plural(s - today, 'day')}`);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function Details({ c, today, closeRef, onClose, onIcs, onToast }: {
  c: Campaign; today: number; closeRef: RefObject<HTMLButtonElement | null>; onClose: () => void; onIcs: () => void; onToast: (m: string) => void;
}) {
  const d = diseaseOf(c.disease);
  const p = partnerOf(c.partner);
  const sp = span(c);
  const st = statusOf(c, today);
  const rounds = roundsIn(c);
  const nextIdx = Math.max(0, rounds.findIndex((r) => r.e >= today));
  const multi = c.rounds.length > 1;

  const [calOpen, setCalOpen] = useState(false);
  const [follow, setFollow] = useState<'idle' | 'form' | 'on'>('idle');
  const [email, setEmail] = useState('');
  const [err, setErr] = useState('');
  const calWrap = useRef<HTMLDivElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!calOpen) return;
    const off = (e: MouseEvent) => { if (!calWrap.current?.contains(e.target as Node)) setCalOpen(false); };
    document.addEventListener('mousedown', off);
    return () => document.removeEventListener('mousedown', off);
  }, [calOpen]);
  useEffect(() => { if (follow === 'form') emailRef.current?.focus(); }, [follow]);
  // DIGIT Button has no aria props for menus: tell screen readers the calendar button opens a menu, and whether it is open.
  useEffect(() => {
    const b = calWrap.current?.querySelector('button');
    if (b) { b.setAttribute('aria-haspopup', 'menu'); b.setAttribute('aria-expanded', String(calOpen)); }
  }, [calOpen]);

  const submitFollow = (e: FormEvent) => {
    e.preventDefault();
    if (!EMAIL_RE.test(email.trim())) { setErr('Enter an email address, like name@example.org.'); return; }
    setErr('');
    setFollow('on');
    onToast(`You are following ${kindOf(c)} in ${countryOf(c.country).name}. We will email ${email.trim()} when its dates or status change.`);
  };
  const openCal = (url: string) => { window.open(url, '_blank', 'noopener'); setCalOpen(false); };

  return (
    <aside className="hcal-details" role="dialog" aria-modal="true" aria-labelledby="hcal-details-title" style={{ '--c': d.colour, '--t': d.tint } as CSSProperties}
      onKeyDown={(e) => { if (e.key === 'Escape' && (calOpen || follow === 'form')) { e.stopPropagation(); setCalOpen(false); if (follow === 'form') setFollow('idle'); } }}>
      <div className="hcal-details-head">
        <span className="hcal-details-kicker"><DiseaseIcon k={c.disease} size={16} /> {diseasesOf(c).map((x) => diseaseOf(x).label).join(', ')}</span>
        <button ref={closeRef} type="button" className="hcal-icon" onClick={onClose} aria-label="Close"><Ico name="close" /></button>
      </div>

      <div className="hcal-details-body">
        <div className="hcal-dx-top">
          <h2 id="hcal-details-title">{kindOf(c)}</h2>
          <div className="hcal-dt-tags">
            <span className={`hcal-status hcal-status--${st.toLowerCase()}`}>{st}</span>
            {multi && <span className="hcal-dx-count">{plural(c.rounds.length, 'round')}</span>}
          </div>

          <div className="hcal-dt-actions">
            {follow === 'on' ? (
              <Button label="Following" variation="secondary" size="medium" icon="Check" onClick={() => { setFollow('idle'); onToast(`You stopped following ${kindOf(c)} in ${countryOf(c.country).name}.`); }} />
            ) : (
              <Button label="Follow" variation="secondary" size="medium" icon="NotificationsNone" onClick={() => setFollow(follow === 'form' ? 'idle' : 'form')} />
            )}
            <div className="hcal-menu-wrap" ref={calWrap}>
              <Button label="Add to my calendar" variation="secondary" size="medium" icon="CalendarToday" onClick={() => setCalOpen(!calOpen)} />
              {calOpen && (
                <div className="hcal-menu hcal-cal-menu" role="menu" aria-label="Add to my calendar">
                  {multi && <p className="hcal-menu-note">Google and Outlook add round {nextIdx + 1} ({fmtRange(rounds[nextIdx].s, rounds[nextIdx].e)}).</p>}
                  <button role="menuitem" type="button" onClick={() => openCal(googleCalUrl(c, nextIdx))}>
                    <span className="hcal-cal-ic hcal-cal-ic--g" aria-hidden>G</span> Google Calendar <Ico name="external" size={14} className="hcal-menu-ext" />
                  </button>
                  <button role="menuitem" type="button" onClick={() => openCal(outlookCalUrl(c, nextIdx))}>
                    <span className="hcal-cal-ic hcal-cal-ic--o" aria-hidden>O</span> Outlook <Ico name="external" size={14} className="hcal-menu-ext" />
                  </button>
                  <button role="menuitem" type="button" onClick={() => { onIcs(); setCalOpen(false); }}>
                    <Ico name="download" size={16} /> {multi ? 'All rounds as a calendar file (.ics)' : 'Calendar file (.ics)'}
                  </button>
                </div>
              )}
            </div>
          </div>

          {follow === 'form' && (
            <form id="hcal-follow" className="hcal-follow" onSubmit={submitFollow} noValidate>
              <label htmlFor="hcal-follow-email">Email address</label>
              <p className="hcal-follow-help">We will email you when the dates or status of this campaign change.</p>
              <div className="hcal-follow-row">
                <input ref={emailRef} id="hcal-follow-email" type="email" autoComplete="email" value={email} placeholder="name@example.org"
                  aria-invalid={!!err} aria-describedby={err ? 'hcal-follow-err' : undefined} onChange={(e) => { setEmail(e.target.value); if (err) setErr(''); }} />
                <button type="submit" className="hcal-btn hcal-btn--primary">Follow</button>
                <button type="button" className="hcal-btn hcal-btn--ghost" onClick={() => { setFollow('idle'); setErr(''); }}>Cancel</button>
              </div>
              {err && <p id="hcal-follow-err" className="hcal-follow-err" role="alert">{err}</p>}
            </form>
          )}
        </div>

        <section className="hcal-dx-sec" aria-labelledby="hcal-about-h">
          <h3 id="hcal-about-h">About this campaign</h3>
          <dl className="hcal-dx-rows">
            <div><dt>Run by</dt><dd className="hcal-dx-run"><Logo id={p.id} size="sm" />{p.name}</dd></div>
            <div><dt>Dates</dt><dd>{fmtRange(sp.start, sp.end)}</dd></div>
            <div><dt>Boundaries</dt><dd>
              <Button label="View all campaign boundaries" variation="link" size="medium" icon="FileDownload" isSuffix
                onClick={() => {
                  const iso = (n: number) => new Date(n * 86400000).toISOString().slice(0, 10);
                  const q = (v: string) => `"${v.replace(/"/g, '""')}"`;
                  const head = ['Campaign', 'Campaign code', 'Country', 'Boundary', 'Disease', 'Partner', 'Campaign platform', 'Start date', 'End date'];
                  const rows = c.districts.map((b) => [kindOf(c), c.code, countryOf(c.country).name, b, diseaseOf(c.disease).label, partnerOf(c.partner).name, sourceLabel(c.source), iso(sp.start), iso(sp.end)]);
                  const csv = '\uFEFF' + [head, ...rows].map((r) => r.map(q).join(',')).join('\r\n');
                  download(`${c.code.replace(/[^\w-]+/g, '-')}-boundaries.csv`, csv, 'text/csv;charset=utf-8');
                  onToast(`Downloaded ${c.districts.length === 1 ? '1 boundary' : `${c.districts.length} boundaries`} as a CSV file. It opens in Excel.`);
                }} />
            </dd></div>
            <div><dt>Campaign platform</dt><dd><span className={`hcal-src hcal-src--${SOURCE_CLASS[c.source]}`}>{sourceLabel(c.source)}</span></dd></div>
          </dl>
        </section>

        {/* Only when there is something to show: HCM cycles, or what a non-digital campaign team reported. */}
        {(c.source === 'HCM Console' || (c.source === 'Non-digital' && !!c.reported?.length)) && (
        <section className="hcal-dx-sec hcal-inside" aria-labelledby="hcal-inside-h">
          <div className="hcal-inside-head">
            <h3 id="hcal-inside-h">What happens during the campaign</h3>
            <span className="hcal-inside-from">{c.source === 'Non-digital' ? 'Told to us by the campaign team' : `From ${c.source}`}</span>
          </div>

          {c.source === 'HCM Console' && (() => {
            const cys = cyclesOf(c);
            const nowCy = Math.max(0, cys.findIndex((cy) => cy.e >= today));
            return (
              <ol className="hcal-dx-cycles">
                {cys.map((cy, i) => {
                  const state = cy.e < today ? 'is-done' : cy.s <= today ? 'is-live' : '';
                  return (
                    <li key={i} className={state}>
                      <details open={i === nowCy}>
                        <summary>
                          <span className="hcal-rounds-dot" aria-hidden />
                          <strong>Cycle {i + 1}</strong>
                          <span>{fmtRange(cy.s, cy.e)}</span>
                          <span className="hcal-when">{whenText(cy.s, cy.e, today)}</span>
                          <Ico name="chevD" size={18} className="hcal-dx-chev" />
                        </summary>
                        <ul className="hcal-dx-deliv">
                          {cy.deliveries.map((dl, j) => (
                            <li key={j} className={dl.e < today ? 'is-done' : dl.s <= today ? 'is-live' : ''}>
                              <span>Delivery {j + 1}</span>
                              <span>{fmtRange(dl.s, dl.e)}</span>
                            </li>
                          ))}
                        </ul>
                      </details>
                    </li>
                  );
                })}
              </ol>
            );
          })()}

          {c.source === 'Non-digital' && (
            c.reported?.length ? (
              <ol className="hcal-reported">
                {c.reported.map((a, i) => {
                  const s0 = toDay(a.start), e0 = toDay(a.end);
                  return (
                    <li key={i} className={e0 < today ? 'is-done' : s0 <= today ? 'is-live' : ''}>
                      <span className="hcal-rounds-dot" aria-hidden />
                      <div>
                        <strong>{a.what}</strong>
                        <span>{fmtRange(s0, e0)} · {whenText(s0, e0, today)}</span>
                      </div>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="hcal-inside-note"><Ico name="info" size={18} /> The campaign team has not told us what happens during this campaign yet.</p>
            )
          )}

          {c.source !== 'HCM Console' && c.source !== 'Non-digital' && (
            <>
              <ol className="hcal-rounds">
                {rounds.map((r, i) => (
                  <li key={i} className={r.e < today ? 'is-done' : r.s <= today ? 'is-live' : ''}>
                    <span className="hcal-rounds-dot" aria-hidden />
                    <span>{multi ? `Round ${i + 1}` : 'Campaign'}</span>
                    <span>{fmtRange(r.s, r.e)}</span>
                    <span className="hcal-when">{whenText(r.s, r.e, today)}</span>
                  </li>
                ))}
              </ol>
              <p className="hcal-inside-note"><Ico name="info" size={18} /> {c.source} shares only the campaign dates. What happens inside this campaign is not available from {c.source} yet.</p>
            </>
          )}
        </section>
        )}
      </div>
    </aside>
  );
}
