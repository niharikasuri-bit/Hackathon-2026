/**
 * #/view: the public Health Campaign Calendar.
 *  - #/view                 home: title + live globe (click a country), room for the assistant
 *  - #/view/country/NGA     one country: the calendar (month, week, year, day, timeline) for that country
 * Home layout follows the ESPEN Implementation Unit Planner: text panel on the left, the map fills the right.
 */
import { loadMy } from '../setup/myStore';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Button, Dropdown } from '@egovernments/digit-ui-components';
import { LOGO } from '../logo';
import { CAMPAIGNS, COUNTRIES, DISEASES, countryOf, diseaseOf, toDay, todayDay, type Campaign, type DiseaseKey } from './data';
import { Globe, type CountryInfo } from './Globe';
import { MAP_COLOUR, ViewMode } from './ViewMode';
import './cal.css';
import './planner.css';

const runsOn = (c: Campaign, d: number) => c.rounds.some((r) => toDay(r.start) <= d && d <= toDay(r.end));
const lastDay = (c: Campaign) => Math.max(...c.rounds.map((r) => toDay(r.end)));
const firstDay = (c: Campaign) => Math.min(...c.rounds.map((r) => toDay(r.start)));
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

const routeCountry = () => { if (/^#\/view\/all/.test(window.location.hash)) return 'ALL'; const m = window.location.hash.match(/^#\/view\/country\/([A-Z]{3}(?:,[A-Z]{3})*)/); return m ? m[1] : null; };

export function Planner() {
  const today = useMemo(() => todayDay(), []);
  const [country, setCountry] = useState<string | null>(routeCountry);
  const [toast, setToast] = useState<string | null>(null);
  const h1 = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const on = () => {
      setCountry(routeCountry());
      // Picking countries in the filter keeps the person in the filter.
      if (sessionStorage.getItem('hcc-keep-focus')) { sessionStorage.removeItem('hcc-keep-focus'); return; }
      window.scrollTo(0, 0); setTimeout(() => h1.current?.focus(), 0);
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 3200); return () => clearTimeout(t); }, [toast]);
  const goCountry = (code: string | null) => { window.location.hash = code ? `#/view/country/${code}` : '#/view'; };
  // Signed in: the country picker and the sign-in button are not needed here.
  const signedIn = !!loadMy().profile.org.trim();
  // Back from a country: signed in, back to the page before; otherwise back to the globe.
  const goBack = () => {
    if (!loadMy().profile.org.trim()) { window.location.hash = '#/view'; return; }
    const prev = sessionStorage.getItem('hcc-prev');
    window.location.hash = prev && !prev.startsWith('#/view/country') && !prev.startsWith('#/login') ? prev : '#/home';
  };
  const goAll = () => { window.location.hash = '#/view/all'; };
  const all = country === 'ALL';

  const withData = COUNTRIES.filter((ct) => CAMPAIGNS.some((c) => c.country === ct.code));
  const countryOptions = [{ code: '', name: 'All countries' }, ...withData.map((c) => ({ code: c.code, name: c.name }))];
  // One or more countries: #/view/country/NGA or #/view/country/NGA,KEN
  const codes = country && !all ? country.split(',').filter((c) => COUNTRIES.some((x) => x.code === c)) : [];
  const ct = codes.length ? { code: codes.join(','), name: codes.map((c) => countryOf(c).name).join(', ') } : null;
  const mine = CAMPAIGNS.filter((c) => codes.includes(c.country));
  const pickCountries = (list: string[]) => { if (list.length) goCountry(list.join(',')); else goAll(); };

  return (
    <div className="hcal pl">
      <a className="pl-skip" href="#pl-main" onClick={(e) => { e.preventDefault(); h1.current?.focus(); }}>Skip to content</a>
      <header className="pl-top" id="pl-top">
        <a className="hcal-brand" href="#/view" aria-label="Health Campaign Calendar, home">
          <img src={LOGO} alt="DIGIT" className="hcal-digit" />
          <span className="hcal-brand-rule" aria-hidden />
          <span className="hcal-brand-name">Health Campaign Calendar</span>
        </a>
        <div className="pl-top-right">
          <Button label="Add Campaign to Calendar" variation="primary" size="small" icon="Add" className="pl-login" onClick={() => { window.location.hash = signedIn ? '#/add' : '#/login'; }} />
        </div>
      </header>

      <main id="pl-main">
        {all ? (
          <ViewMode allCountries onCountry={signedIn ? undefined : pickCountries}
            heading={
              <>
              <Button label="Back" variation="link" icon="ArrowBack" size="small" className="pl-back-link" onClick={goBack} />
              <div className="pl-country-bar">
                <h1 ref={h1} tabIndex={-1}>All countries</h1>
                <ul className="pl-stats" aria-label="Summary"><li>{plural(CAMPAIGNS.length, 'campaign')}</li><li>{plural(withData.length, 'country', 'countries')}</li><li className="is-live"><i aria-hidden="true" />{plural(CAMPAIGNS.filter((c) => runsOn(c, today)).length, 'campaign')} running today</li></ul>
              </div>
              </>
            } />
        ) : !ct ? (
          <section className="pl-home" aria-labelledby="pl-h1">
            <div className="pl-home-text">
              <div className="pl-home-intro">
                <p className="pl-eyebrow">Health Campaign Calendar</p>
                <h1 id="pl-h1" ref={h1} tabIndex={-1}>Health campaigns, on one shared calendar.</h1>
                <p className="pl-hero-sub">See who is running which health campaign, in which places, and on which dates. Then plan your next campaign with the full picture in view.</p>
                <div className="pl-find">
                  <span className="pl-label" id="pl-find-l">See campaigns in a country</span>
                  <p className="pl-find-hint">Choose a country to open its campaign calendar.</p>
                  <Dropdown option={countryOptions.slice(1)} optionKey="name" selected={undefined} placeholder="Type a country name"
                    select={(o: { code: string }) => goCountry(o.code)} isSearchable ariaLabel="See campaigns in a country" t={(x: string) => x} />
                </div>
              </div>
            </div>
            <div className="pl-home-globe">
              <HeroGlobe today={today} onPick={goCountry} />
            </div>
          </section>
        ) : (
          <>
            <ViewMode country={ct.code} onCountry={signedIn ? undefined : pickCountries}
              heading={
                <>
                <Button label="Back" variation="link" icon="ArrowBack" size="small" className="pl-back-link" onClick={goBack} />
                <div className="pl-country-bar">
                  <h1 ref={h1} tabIndex={-1}>{ct.name}</h1>
                  <ul className="pl-stats" aria-label="Summary"><li>{plural(mine.length, 'campaign')}</li><li className="is-live"><i aria-hidden="true" />{plural(mine.filter((c) => runsOn(c, today)).length, 'campaign')} running today</li></ul>
                </div>
                </>
              } />
          </>
        )}
      </main>

      <Assistant country={codes.length === 1 ? codes[0] : null} />
      {toast && <div className="hcal-toast" role="status">{toast}</div>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Room for the assistant: the box is in place, the assistant is not   */
/* connected yet, so asking says so instead of pretending to answer.   */
/* ------------------------------------------------------------------ */

const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };
const SUGGEST = ['Which campaigns are running today?', 'Polio campaigns in January', 'Who runs campaigns in Nigeria?'];
const NOT_YET = 'I am not connected yet, so I cannot answer that. For now, search by country on the left or click a country with a dark outline on the globe.';
type Msg = { from: 'bot' | 'me'; text: string };

/** A friendly helper face: blinks, looks at the pointer, waves on hover. Decorative: the buttons around it carry the names. */
function Buddy({ size = 56, waving = false }: { size?: number; waving?: boolean }) {
  const svg = useRef<SVGSVGElement>(null);
  const eyes = useRef<SVGGElement>(null);
  useEffect(() => {
    let raf = 0;
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = svg.current?.getBoundingClientRect();
        if (!r || !eyes.current) return;
        const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height * 0.45);
        const d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 200) * 1.8;
        eyes.current.setAttribute('transform', `translate(${((dx / d) * k).toFixed(2)} ${((dy / d) * k).toFixed(2)})`);
      });
    };
    window.addEventListener('pointermove', move);
    return () => { window.removeEventListener('pointermove', move); cancelAnimationFrame(raf); };
  }, []);
  return (
    <svg ref={svg} className={`pl-bud${waving ? ' is-waving' : ''}`} width={size} height={size} viewBox="0 0 64 64" aria-hidden focusable="false">
      <circle cx="32" cy="32" r="32" fill="#fbeee8" />
      <clipPath id="pl-bud-clip"><circle cx="32" cy="32" r="32" /></clipPath>
      <g clipPath="url(#pl-bud-clip)">
        <path d="M8 66c2-13 12-19 24-19s22 6 24 19z" fill="#0b4b66" />
        <path d="M27 47l5 6 5-6" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" />
        <rect x="28" y="38" width="8" height="9" rx="3" fill="#8d5524" />
        <circle cx="32" cy="28" r="13" fill="#a86b3c" />
        <path d="M18.6 28c-.6-10 5.6-16.4 13.4-16.4S46 18 45.4 28c-2.2-5.6-6.6-8.6-13.4-8.6S20.8 22.4 18.6 28z" fill="#2b1b12" />
        <circle cx="25" cy="33" r="2.2" fill="#e58b6b" opacity=".55" />
        <circle cx="39" cy="33" r="2.2" fill="#e58b6b" opacity=".55" />
        <g ref={eyes}><g className="pl-bud-blink"><circle cx="27" cy="28.5" r="1.9" fill="#1d1d1d" /><circle cx="37" cy="28.5" r="1.9" fill="#1d1d1d" /></g></g>
        <path d="M27.5 34c2.4 2.4 6.6 2.4 9 0" fill="none" stroke="#3a1f10" strokeWidth="1.6" strokeLinecap="round" />
      </g>
      <g className="pl-bud-hand"><path d="M50 52l5-11" stroke="#0b4b66" strokeWidth="4" strokeLinecap="round" /><circle cx="55.5" cy="39" r="3.6" fill="#a86b3c" /></g>
    </svg>
  );
}

/** The chat: one fixed button, same spot on every screen. What it suggests, and what "here" means, follow the screen. */
export function Assistant({ country, notYet = NOT_YET }: { country: string | null; notYet?: string }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [typing, setTyping] = useState(false);
  const [hover, setHover] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const name = country ? countryOf(country).name : null;
  const suggest = name
    ? [`What is running in ${name} today?`, `When is the next campaign in ${name}?`, `Who runs campaigns in ${name}?`]
    : SUGGEST;

  // When the screen changes, say so in the chat, so the person knows what "here" now means.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    setMsgs((m) => (m.length ? [...m, { from: 'bot', text: name ? `You are now looking at ${name}. I will answer about its campaigns.` : 'You are now looking at all countries.' }] : m));
  }, [name]);

  const send = (text: string) => {
    const t = text.trim();
    if (!t || typing) return;
    setMsgs((m) => [...m, { from: 'me', text: t }]);
    setQ('');
    setTyping(true);
    setTimeout(() => { setTyping(false); setMsgs((m) => [...m, { from: 'bot', text: notYet }]); }, 900);
  };
  const ask = (e?: FormEvent) => { e?.preventDefault(); send(q); };
  const close = () => { setOpen(false); opener.current?.focus(); };
  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight }); }, [msgs, typing]);
  useEffect(() => {
    if (!open) return;
    input.current?.focus();
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open]);
  return (
    <div className="pl-assist">
      {open && (
        <form id="pl-ask" className="pl-ask" onSubmit={ask} role="dialog" aria-labelledby="pl-ask-h">
          <div className="pl-ask-head">
            <Buddy size={40} waving={msgs.length === 0} />
            <div>
              <h2 id="pl-ask-h">Kalenda</h2>
              <span className="pl-ask-role">Your campaign calendar helper</span>
            </div>
            <button type="button" className="pl-ask-close" onClick={close} aria-label="Close">
              <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden focusable="false"><path fill="currentColor" d="M19 6.4 17.6 5 12 10.6 6.4 5 5 6.4 10.6 12 5 17.6 6.4 19 12 13.4 17.6 19 19 17.6 13.4 12z" /></svg>
            </button>
          </div>
          <div className="pl-chat" ref={log} aria-live="polite">
            <p className="pl-msg is-bot">{greeting()}! {name ? `I can help with campaigns in ${name}: what runs where, when, and who runs it.` : 'I can help you find which campaigns run where, when, and who runs them.'}</p>
            {msgs.map((m, i) => <p key={i} className={`pl-msg ${m.from === 'me' ? 'is-me' : 'is-bot'}`}>{m.text}</p>)}
            {typing && <p className="pl-msg is-bot pl-typing"><span className="pl-sr">Typing</span><i aria-hidden /><i aria-hidden /><i aria-hidden /></p>}
            {!typing && (msgs.length === 0 || msgs[msgs.length - 1].from === 'bot') && (
              <div className="pl-suggest" aria-label="Try asking">
                {suggest.map((t) => <button key={t} type="button" onClick={() => send(t)}>{t}</button>)}
              </div>
            )}
          </div>
          <div className="pl-ask-row">
            <label htmlFor="pl-ask-in" className="pl-sr">Your question</label>
            <input id="pl-ask-in" ref={input} type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder={name ? `Ask about ${name}` : 'Type your question'} />
            <Button label="Ask" variation="primary" size="medium" className="pl-ask-btn" onClick={ask} />
          </div>
        </form>
      )}
      <button ref={opener} type="button" className="pl-assist-open" aria-expanded={open} aria-controls="pl-ask"
        onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)} onFocus={() => setHover(true)} onBlur={() => setHover(false)}
        onClick={() => (open ? close() : setOpen(true))}>
        <Buddy size={44} waving={hover} />
        <span>Ask Kalenda</span>
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Home globe: turns on its own, colours each country by the disease  */
/* running there now (or next); click a country to open its page.     */
/* ------------------------------------------------------------------ */

function HeroGlobe({ today, onPick }: { today: number; onPick: (code: string) => void }) {
  const [hover, setHover] = useState<string | null>(null);
  const [only, setOnly] = useState<DiseaseKey | null>(null);
  const [liveOnly, setLiveOnly] = useState(false);
  const dz = only, lv = liveOnly;
  const shown = useMemo(() => CAMPAIGNS.filter((c) => (!dz || c.disease === dz) && (!lv || runsOn(c, today))), [dz, lv, today]);
  const countries = useMemo(() => COUNTRIES.filter((ct) => shown.some((c) => c.country === ct.code)), [shown]);
  const info = useMemo(() => {
    const m = new Map<string, CountryInfo>();
    for (const ct of countries) {
      const list = shown.filter((c) => c.country === ct.code);
      const now = list.find((c) => runsOn(c, today));
      const next = list.filter((c) => lastDay(c) >= today).sort((a, b) => firstDay(a) - firstDay(b))[0];
      m.set(ct.code, { colour: MAP_COLOUR[(now ?? next ?? list[0]).disease], live: !!now });
    }
    return m;
  }, [countries, shown, today]);
  const liveList = CAMPAIGNS.filter((c) => runsOn(c, today) && (!only || c.disease === only));
  const filtered = !!only || liveOnly;
  // "On the calendar": these are campaigns organisations put on the shared calendar, not campaigns DIGIT runs.
  const count = 'On the calendar: ' + (filtered
    ? `${plural(shown.length, `${only ? diseaseOf(only).short + ' ' : ''}campaign`)}${liveOnly ? ' running today' : ''} in ${plural(countries.length, 'country', 'countries')}`
    : `${plural(liveList.length, 'campaign')} running today in ${plural(new Set(liveList.map((c) => c.country)).size, 'country', 'countries')}`);
  return (
    <div className="pl-globe">
      <p className="pl-globe-count" aria-live="polite"><i aria-hidden />{count}</p>
      <Globe countries={countries} info={info} picked={null} hover={hover} onHover={setHover} onPick={onPick} turnOnHover={false}
        tip={(code) => {
          const list = shown.filter((c) => c.country === code);
          // Three plain groups: running today, not started yet, already over.
          const when = (c: Campaign) => (runsOn(c, today) ? 'now' : firstDay(c) > today ? 'soon' : 'done');
          const group = (w: string) => DISEASES.map((d) => ({ d, n: list.filter((c) => c.disease === d.key && when(c) === w).length })).filter((x) => x.n);
          const row = ({ d, n }: { d: (typeof DISEASES)[number]; n: number }) => <li key={d.key}><i style={{ background: MAP_COLOUR[d.key] }} />{d.short}{n > 1 && <b> ×{n}</b>}</li>;
          const running = group('now'), soon = group('soon'), done = group('done');
          return (
            <div className="pl-tipcard">
              <strong>{countryOf(code).name} <span>· {plural(list.length, 'campaign')}</span></strong>
              {running.length > 0 && <><span className="pl-tip-grp is-live"><b />Running today</span><ul className="pl-tip-dz">{running.map(row)}</ul></>}
              {soon.length > 0 && <><span className="pl-tip-grp">Coming up</span><ul className="pl-tip-dz">{soon.map(row)}</ul></>}
              {done.length > 0 && <><span className="pl-tip-grp">Finished</span><ul className="pl-tip-dz">{done.map(row)}</ul></>}
            </div>
          );
        }} />
      <div className="pl-key" role="group" aria-label="Show on the globe">
        {DISEASES.map((d) => (
          <button key={d.key} type="button" aria-pressed={only === d.key} className={only === d.key ? 'is-on' : ''}
            onClick={() => setOnly(only === d.key ? null : d.key)}>
            <i style={{ background: MAP_COLOUR[d.key] }} aria-hidden />{d.short}
          </button>
        ))}
        <button type="button" aria-pressed={liveOnly} className={`pl-key-live${liveOnly ? ' is-on' : ''}`}
          onClick={() => setLiveOnly(!liveOnly)}>
          <i aria-hidden />Running today
        </button>
      </div>
      {/* always takes its space, so the key never shifts under the pointer */}
      <button type="button" className="pl-key-clear" hidden={!filtered} onClick={() => { setOnly(null); setLiveOnly(false); }}>Show all</button>
    </div>
  );
}
