/**
 * #/view: the public Health Campaign Calendar.
 *  - #/view                 home: title + live globe (click a country), room for the assistant
 *  - #/view/country/NGA     one country: the calendar (month, week, year, day, timeline) for that country
 * Home layout follows the ESPEN Implementation Unit Planner: text panel on the left, the map fills the right.
 */
import { loadMy } from '../setup/myStore';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button, Dropdown } from '@egovernments/digit-ui-components';
import { LOGO } from '../logo';
import { CAMPAIGNS, COUNTRIES, DISEASES, countryOf, hasDisease, diseaseOf, toDay, todayDay, type Campaign, type DiseaseKey } from './data';
import { Globe, type CountryInfo } from './Globe';
import { MAP_COLOUR, ViewMode } from './ViewMode';
import { Assistant } from './Kalenda';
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
          <ViewMode allCountries onCountry={pickCountries}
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
                <p className="pl-hero-sub">See who is running which health campaign, in which boundaries, and on which dates. Then plan your next campaign with the full picture in view.</p>
                <div className="pl-find">
                  <span className="pl-label" id="pl-find-l">See health campaigns running in a country</span>
                  <p className="pl-find-hint">Choose a country to see the health campaigns running there and when they run.</p>
                  <Dropdown option={countryOptions.slice(1)} optionKey="name" selected={undefined} placeholder="Type a country name"
                    select={(o: { code: string }) => goCountry(o.code)} isSearchable ariaLabel="See health campaigns running in a country" t={(x: string) => x} />
                </div>
              </div>
            </div>
            <div className="pl-home-globe">
              <HeroGlobe today={today} onPick={goCountry} />
            </div>
          </section>
        ) : (
          <>
            <ViewMode country={ct.code} onCountry={pickCountries}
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

export { Assistant };

/* ------------------------------------------------------------------ */
/* Home globe: turns on its own, colours each country by the disease  */
/* running there now (or next); click a country to open its page.     */
/* ------------------------------------------------------------------ */

function HeroGlobe({ today, onPick }: { today: number; onPick: (code: string) => void }) {
  const [hover, setHover] = useState<string | null>(null);
  const [only, setOnly] = useState<DiseaseKey | null>(null);
  const [liveOnly, setLiveOnly] = useState(false);
  const dz = only, lv = liveOnly;
  const shown = useMemo(() => CAMPAIGNS.filter((c) => (!dz || hasDisease(c, dz)) && (!lv || runsOn(c, today))), [dz, lv, today]);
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
  const liveList = CAMPAIGNS.filter((c) => runsOn(c, today) && (!only || hasDisease(c, only)));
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
          const row = ({ d, n }: { d: (typeof DISEASES)[number]; n: number }) => <li key={d.key}><i style={{ background: MAP_COLOUR[d.key] }} />{d.short} - {plural(n, 'campaign')}</li>;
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
