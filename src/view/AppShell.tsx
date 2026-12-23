import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { CSSProperties, MouseEvent, ReactNode } from 'react';
import { Button, Dropdown } from '@egovernments/digit-ui-components';
import { Icon } from '../components/Icon';
import { LOGO } from '../logo';
import { loadMy } from '../setup/myStore';
import { CAMPAIGNS, COUNTRIES, countryOf, diseaseOf, fmt, fmtRange, kindOf, partnerOf, span, toDay, todayDay, type Campaign, type DiseaseKey } from './data';
import { Assistant } from './Planner';
import { DiseaseIcon } from './icons';
import './home.css';
import './cal.css';
import './planner.css';
import './shell.css';

/**
 * The signed-in DIGIT Campaign Calendar, in the SaaS console's shell:
 * top bar (organisation, DIGIT logo) and the side nav (Home, My Calendar, Add Campaign).
 * Home is the landing page: a greeting, updates on the campaigns they follow, then the calendar.
 */

export type ShellPage = 'home' | 'my' | 'add' | 'profile' | 'changes';
const NAV: { id: ShellPage; label: string; icon: string; href: string }[] = [
  { id: 'home', label: 'Home', icon: 'Home', href: '#/home' },
  { id: 'my', label: 'My Campaigns', icon: 'CalendarToday', href: '#/my' },
  { id: 'profile', label: 'My Profile', icon: 'Person', href: '#/profile' },
];

const initials = (s: string) =>
  s.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('') || 'D';

export function AppShell({ page, children }: { page: ShellPage; children: ReactNode }) {
  const [profile, setProfile] = useState(() => loadMy().profile);
  // A new page always starts at the top-left, never shifted sideways.
  useEffect(() => { window.scrollTo(0, 0); }, [page]);
  useEffect(() => {
    const on = () => setProfile(loadMy().profile);
    window.addEventListener('hcc-my-change', on);
    return () => window.removeEventListener('hcc-my-change', on);
  }, []);
  const org = profile.org.trim() || 'My organisation';
  const [unread, setUnread] = useState(() => updatesFor().filter((u) => u.unread).length);
  useEffect(() => {
    const on = () => setUnread(updatesFor().filter((u) => u.unread).length);
    window.addEventListener('hcc-read', on);
    return () => window.removeEventListener('hcc-read', on);
  }, []);
  return (
    <div className="sh cs" onClickCapture={(e) => { if ((e.target as HTMLElement).closest('a[href^="#/view"]')) sessionStorage.setItem('hcc-leave', '1'); }}>
      <a className="sh-skip" href="#main">Skip to main content</a>
      <header className="sh-top">
        <a className="sh-org cs-digit-link" href="#/view" aria-label="DIGIT: open the public calendar">
          <img className="sh-digit" src={LOGO} alt="" width={528} height={124} />
        </a>
        <div className="sh-top-end cs-top-end">
          <a className="cs-bell" href="#/home" aria-label={unread ? `${unread} new updates on campaigns you follow` : 'Updates on campaigns you follow'}
            onClick={() => window.setTimeout(() => document.getElementById('cs-updates')?.focus(), 50)}>
            <Icon name="NotificationsNone" size={22} />
            {unread > 0 && <span className="cs-badge" aria-hidden="true">{unread}</span>}
          </a>
          <span className="cs-top-rule" aria-hidden="true" />
          <a className="sh-org cs-org" href="#/profile" aria-label={`My Profile: ${org}`} aria-current={page === 'profile' ? 'page' : undefined}>
            {profile.logo ? (
              <img src={profile.logo} alt="" className="sh-org-logo" />
            ) : (
              <span className="sh-org-mark" aria-hidden="true">{initials(org)}</span>
            )}
            <span className="sh-org-name">{org}</span>
          </a>
        </div>
      </header>
      <div className="sh-body">
        <nav className="sh-nav cs-nav" aria-label="Campaign Calendar">
          <ul>
            {NAV.map((n) => (
              <li key={n.id}>
                <a className="sh-nav-item" href={n.href} data-label={n.label} aria-current={page === n.id || ((page === 'changes' || page === 'add') && n.id === 'my') ? 'page' : undefined}>
                  <Icon name={n.icon} size={20} />
                  <span className="sh-nav-label">{n.label}</span>
                </a>
              </li>
            ))}
          </ul>
          <div className="sh-nav-foot">
            <p className="sh-powered">
              Powered by <img src={LOGO} alt="DIGIT" width={528} height={124} />
            </p>
          </div>
        </nav>
        <div className="sh-content">
          <main id="main" className="sh-main cs-main" tabIndex={-1}>
            {children}
          </main>
        </div>
      </div>
      {/* Kalenda on Home and My Campaigns, always in the same spot */}
      {(page === 'home' || page === 'my') && (
        <div className="pl cs-assist">
          <Assistant country={profile.country || loadMy().campaigns[0]?.country || null} />
        </div>
      )}
    </div>
  );
}

/* ---------------- updates on followed campaigns ---------------- */

type Update = { id: string; kind: 'starts' | 'changed' | 'new' | 'done'; c: Campaign; when: string; unread: boolean; text: string };

/** Prototype: updates made from the calendar's own campaigns, as if they were followed. */
function updatesFor(): Update[] {
  const today = todayDay();
  const others = CAMPAIGNS.filter((c) => c.partner !== 'mine');
  const upcoming = others.filter((c) => span(c).start > today).sort((a, b) => span(a).start - span(b).start);
  const ended = others.filter((c) => span(c).end < today).sort((a, b) => span(b).end - span(a).end);
  const out: Update[] = [];
  const by = (c: Campaign) => partnerOf(c.partner)?.name ?? 'An organisation';
  const where = (c: Campaign) => countryOf(c.country).name;
  const range = (c: Campaign) => fmtRange(span(c).start, span(c).end);
  if (upcoming[0]) {
    const c = upcoming[0];
    const n = span(c).start - today;
    out.push({ id: 'u1', kind: 'starts', c, when: '1 hour ago', unread: true, text: `${kindOf(c)} in ${where(c)} starts in ${n} ${n === 1 ? 'day' : 'days'}, on ${fmt(span(c).start)}.` });
  }
  if (upcoming[1]) {
    const c = upcoming[1];
    out.push({ id: 'u2', kind: 'changed', c, when: 'Yesterday', unread: true, text: `${by(c)} changed the dates of ${kindOf(c)} in ${where(c)}. It now runs ${range(c)}.` });
  }
  if (ended[0]) {
    const c = ended[0];
    out.push({ id: 'u4', kind: 'done', c, when: '4 days ago', unread: false, text: `${kindOf(c)} in ${where(c)} by ${by(c)} has finished.` });
  }
  // "Mark All as Read" is remembered, so the bell and the list agree after it.
  const read = localStorage.getItem('hcc-read') === '1';
  return read ? out.map((u) => ({ ...u, unread: false })) : out;
}

const UPDATE_LABEL: Record<Update['kind'], string> = { starts: 'Starting soon', changed: 'Dates changed', new: 'New campaign', done: 'Finished' };

/* ---------------- your country: upcoming campaigns and clashes ---------------- */

const COUNTRY_OPTIONS = COUNTRIES.filter((ct) => CAMPAIGNS.some((c) => c.country === ct.code)).map((ct) => ({ code: ct.code, name: ct.name }));
const orgName = (c: Campaign) => (c.partner === 'mine' ? 'your organisation' : partnerOf(c.partner)?.name ?? 'An organisation');

type Clash = { id: string; a: Campaign; b: Campaign; from: number; to: number; areas: string[]; mine: boolean };

/** Two upcoming or running campaigns by different organisations in the same country on the same days. */
function clashesIn(country: string, today: number): Clash[] {
  const list = CAMPAIGNS.filter((c) => c.country === country && span(c).end >= today);
  const out: Clash[] = [];
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i]!, b = list[j]!;
      if (a.partner === b.partner) continue;
      let from = 0, to = -1;
      for (const ra of a.rounds) for (const rb of b.rounds) {
        const lo = Math.max(toDay(ra.start), toDay(rb.start), today), hi = Math.min(toDay(ra.end), toDay(rb.end));
        if (hi >= lo && hi - lo > to - from) { from = lo; to = hi; }
      }
      if (to < from) continue;
      const areas = a.districts.filter((d) => b.districts.some((x) => x.toLowerCase() === d.toLowerCase()));
      out.push({ id: `${a.id}-${b.id}`, a, b, from, to, areas, mine: a.partner === 'mine' || b.partner === 'mine' });
    }
  }
  return out.sort((x, y) => Number(y.mine) - Number(x.mine) || y.areas.length - x.areas.length || x.from - y.from);
}

/* ---------------- campaign card ---------------- */

function CampCard({ href, disease, title, where, start, end, today, sub, logo }: {
  href: string; disease: DiseaseKey; title: string; where: string; start: number; end: number; today: number; sub: string; logo?: string;
}) {
  const d = diseaseOf(disease);
  const status = end < today ? 'Finished' : start <= today ? 'Running now' : start - today <= 14 ? `Starts in ${start - today} ${start - today === 1 ? 'day' : 'days'}` : start - today <= 60 ? `Starts in ${Math.round((start - today) / 7)} weeks` : `Starts in ${Math.round((start - today) / 30)} months`;
  return (
    <a className="hw-camp" href={href} style={{ '--t': d.tint, '--c': d.colour } as CSSProperties}>
      <span className="hw-camp-top">
        <span className="hw-camp-dz"><DiseaseIcon k={disease} size={16} />{d.short}</span>
        <span className={`hw-camp-st${start <= today && end >= today ? ' is-live' : ''}`}>{status}</span>
      </span>
      <span className="hw-camp-body">
        <strong>{title}</strong>
        <span><Icon name="LocationOn" size={16} />{where}</span>
        <span><Icon name="CalendarToday" size={16} />{fmtRange(start, end)}</span>
        <span className="hw-camp-sub">{logo && <img className="hw-camp-logo" src={logo} alt="" />}{sub}</span>
      </span>
    </a>
  );
}

/** Decorative: a globe with campaign pins and a calendar page, for the country search. */
function FindArt() {
  return (
    <svg className="hw-find-art" viewBox="0 0 260 120" width="260" height="120" aria-hidden="true" focusable="false">
      <ellipse cx="130" cy="112" rx="92" ry="6" fill="#eef0f1" />
      <circle cx="118" cy="58" r="48" fill="#e6eef5" />
      <path d="M86 40c8-6 18-4 22 2s-2 12 4 16 14 0 16 8-8 12-14 12-10 8-18 6-8-10-12-16-6-22 2-28z" fill="#b9cfdf" />
      <path d="M128 22c10-2 20 2 26 10s2 14-6 14-10-6-16-4-10-2-10-8 2-10 6-12z" fill="#b9cfdf" />
      <path d="M140 66c6-2 14 0 16 6s-4 14-10 16-10-4-10-10 0-10 4-12z" fill="#b9cfdf" />
      <circle cx="118" cy="58" r="48" fill="none" stroke="#0b4b66" strokeWidth="2" opacity="0.35" />
      <g>
        <path d="M100 34c-6 0-10 4-10 10 0 7 10 16 10 16s10-9 10-16c0-6-4-10-10-10z" fill="#c84c0e" />
        <circle cx="100" cy="44" r="3.5" fill="#fff" />
      </g>
      <g>
        <path d="M146 52c-5 0-8 3-8 8 0 6 8 13 8 13s8-7 8-13c0-5-3-8-8-8z" fill="#0b4b66" />
        <circle cx="146" cy="60" r="3" fill="#fff" />
      </g>
      <g transform="translate(170 30)">
        <rect x="0" y="6" width="62" height="58" rx="8" fill="#fff" stroke="#d6d5d4" />
        <rect x="0" y="6" width="62" height="16" rx="8" fill="#c84c0e" />
        <rect x="0" y="16" width="62" height="6" fill="#c84c0e" />
        <rect x="14" y="0" width="5" height="12" rx="2.5" fill="#0b4b66" />
        <rect x="43" y="0" width="5" height="12" rx="2.5" fill="#0b4b66" />
        <g fill="#eef0f1">
          <rect x="8" y="30" width="10" height="8" rx="2" /><rect x="26" y="30" width="10" height="8" rx="2" /><rect x="44" y="30" width="10" height="8" rx="2" />
          <rect x="8" y="44" width="10" height="8" rx="2" /><rect x="44" y="44" width="10" height="8" rx="2" />
        </g>
        <rect x="26" y="44" width="10" height="8" rx="2" fill="#fbeee8" stroke="#c84c0e" />
      </g>
      <g transform="translate(26 38)">
        <rect x="0" y="0" width="54" height="30" rx="8" fill="#fff" stroke="#d6d5d4" />
        <rect x="8" y="8" width="8" height="14" rx="2" fill="#8ac5a1" />
        <rect x="20" y="9" width="26" height="5" rx="2.5" fill="#d6d5d4" />
        <rect x="20" y="17" width="18" height="5" rx="2.5" fill="#eef0f1" />
      </g>
    </svg>
  );
}

/* ---------------- Home ---------------- */

export function CalHome() {
  const uid = useId();
  const h1 = useRef<HTMLHeadingElement>(null);
  const my = loadMy();
  const first = (my.profile.name.trim().split(/\s+/)[0] || 'there');
  const [updates, setUpdates] = useState(updatesFor);
  const markAllRead = () => {
    localStorage.setItem('hcc-read', '1');
    setUpdates(updates.map((u) => ({ ...u, unread: false })));
    window.dispatchEvent(new Event('hcc-read'));
  };
  const unread = updates.filter((u) => u.unread).length;
  const mine = my.campaigns;
  const today = useMemo(() => todayDay(), []);
  // The countries from the profile (first one leads), or else the country of the first campaign.
  const homeC = my.profile.countries?.[0] || my.profile.country || mine[0]?.country || '';
  const myCountries = my.profile.countries?.length ? my.profile.countries : homeC ? [homeC] : [];
  const comingAll = CAMPAIGNS.filter((c) => c.partner !== 'mine' && span(c).end >= today && span(c).start <= today + 90 && (!myCountries.length || myCountries.includes(c.country)))
    .sort((a, b) => span(a).start - span(b).start);
    // Chances to work together: other organisations' campaigns on the same days as one of yours, in the same country.
  const pickC = homeC;
  const shownOther = comingAll;
  const jump = (id: string) => (e: MouseEvent) => {
    e.preventDefault();
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    el.focus({ preventScroll: true });
    el.classList.remove('is-flash');
    void el.offsetWidth;
    el.classList.add('is-flash');
    window.setTimeout(() => el.classList.remove('is-flash'), 1800);
  };
  const together = useMemo(
    () => myCountries.flatMap((k) => clashesIn(k, today)).filter((x) => x.mine)
      .map((x) => (x.a.partner === 'mine' ? x : { ...x, a: x.b, b: x.a }))
      .sort((x, y) => y.areas.length - x.areas.length || x.from - y.from),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [today, myCountries.join()],
  );

  useEffect(() => {
    h1.current?.focus();
  }, []);

  const now = new Date();
  const hello = now.getHours() < 12 ? 'Good morning' : now.getHours() < 17 ? 'Good afternoon' : 'Good evening';
  const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

  return (
    <div className="cs-home hm hw">
      <header className="pk-head hw-head">
        <h1 ref={h1} tabIndex={-1}>{hello}, {first}</h1>
        <p>See every health campaign on one calendar, add your own, and keep up with the ones you follow.</p>
      </header>


      <section className="hw-find" aria-labelledby={`${uid}-f`}>
        <FindArt />
        <div className="hw-find-text">
          <h2 id={`${uid}-f`}>See health campaigns running in a country</h2>
          <p>Choose a country to see the health campaigns running there and when they run.</p>
        </div>
        <div className="pl hw-find-dd">
          <span className="hw-find-ic" aria-hidden="true"><Icon name="Search" size={22} /></span>
          <Dropdown option={COUNTRY_OPTIONS} optionKey="name" selected={undefined} placeholder="Type a country name"
            select={(o: { code: string }) => { sessionStorage.setItem('hcc-leave', '1'); window.location.hash = `#/view/country/${o.code}`; }}
            isSearchable ariaLabel="See health campaigns running in a country" t={(x: string) => x} />
        </div>
      </section>

      <section className="hw-metrics" aria-labelledby={`${uid}-ov`}>
        <h2 id={`${uid}-ov`} className="ux-visually-hidden">Overview</h2>
        <ul>
          <li className="is-orange">
            <a href="#hw-mine" onClick={jump('hw-mine')}>
              <span className="hw-m-l">My campaigns</span>
              <strong>{mine.length}</strong>
              <span className="hw-m-t"><Icon name="CalendarToday" size={16} />{(() => {
                const on = mine.filter((c) => toDay(c.start) <= today && toDay(c.end) >= today).length;
                const planned = mine.filter((c) => toDay(c.start) > today).length;
                const parts = [on ? `${on} ongoing` : '', planned ? `${planned} planned` : ''].filter(Boolean);
                return parts.length ? parts.join(', ') : mine.length ? 'All finished' : 'None added yet';
              })()}</span>
            </a>
          </li>
          
          <li className="is-green">
            <a href="#hw-same" onClick={jump('hw-same')}>
              <span className="hw-m-l">Campaigns at the same time as yours</span>
              <strong>{together.length}</strong>
              <span className={`hw-m-t${together.length ? ' is-green' : ''}`}><Icon name="AccountTree" size={16} />{together.length ? 'Chances to deliver together' : 'None right now'}</span>
            </a>
          </li>
          <li className="is-purple">
            <a href="#cs-updates" onClick={jump('cs-updates')}>
              <span className="hw-m-l">New updates</span>
              <strong>{unread}</strong>
              <span className="hw-m-t"><Icon name="NotificationsNone" size={16} />On {plural(updates.length, 'campaign')} you follow</span>
            </a>
          </li>
          <li className="is-blue">
            <a href="#hw-other" onClick={jump('hw-other')}>
              <span className="hw-m-l">Other campaigns, next 3 months</span>
              <strong>{comingAll.length}</strong>
              <span className="hw-m-t"><Icon name="Schedule" size={16} />{myCountries.length > 1 ? `In ${myCountries.length} countries` : homeC ? `In ${countryOf(homeC).name}` : 'In all countries'}</span>
            </a>
          </li>
        </ul>
      </section>

      <section className="hw-sec hw-box" id="hw-mine" tabIndex={-1} aria-labelledby={`${uid}-m`}>
        <div className="hw-sec-head">
          <div>
            <h2 id={`${uid}-m`}>My campaigns</h2>
            <p>What people see from {my.profile.org.trim() || 'your organisation'}.</p>
          </div>
          <div className="hw-sec-cta">
            {mine.length > 0 && <Button variation="secondary" label="View All My Campaigns" onClick={() => { window.location.hash = '#/my'; }} />}
            <Button variation="primary" icon="Add" label="Add Campaign" onClick={() => { window.location.hash = '#/add'; }} />
          </div>
        </div>
        {mine.length ? (
          <ul className="hw-cards">
            {mine.slice(0, 4).map((c) => (
              <li key={c.id}>
                <CampCard href="#/my" disease={c.disease} title={c.name} where={countryOf(c.country)?.name ?? c.country}
                  start={toDay(c.start)} end={toDay(c.end)} today={today} sub={`${plural(c.followers.length, 'follower')}`} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="hw-card hw-none"><p>You have not added a campaign yet.</p></div>
        )}
      </section>

      <div className="hw-grid">

        <section className="hw-card" id="hw-same" tabIndex={-1} aria-labelledby={`${uid}-tw`}>
          <header className="hw-card-head">
            <span className="hw-ic is-green" aria-hidden="true"><Icon name="AccountTree" size={20} /></span>
            <div>
              <h2 id={`${uid}-tw`}>Campaigns on the same days as yours</h2>
            </div>
          </header>
          <div className="hw-body">
            {together.length ? (
              <ul className="hw-list">
                {together.map((k) => (
                  <li key={k.id}>
                    <span className="hm-pair" aria-hidden="true">
                      <span style={{ background: diseaseOf(k.a.disease).tint, color: diseaseOf(k.a.disease).colour }}><DiseaseIcon k={k.a.disease} size={18} /></span>
                      <span style={{ background: diseaseOf(k.b.disease).tint, color: diseaseOf(k.b.disease).colour }}><DiseaseIcon k={k.b.disease} size={18} /></span>
                    </span>
                    <div className="hw-text">
                      <strong>{kindOf(k.b)} by {orgName(k.b)}</strong>
                      <span>Same days as your {kindOf(k.a)}: {fmtRange(k.from, k.to)}, {k.areas.length ? `both in ${k.areas.slice(0, 3).join(', ')}` : `both in ${countryOf(k.b.country).name}`}</span>
                    </div>
                    <a className="hw-go" href={`#/view/country/${k.b.country}`}>
                      See Details<span className="ux-visually-hidden"> of {kindOf(k.b)} by {orgName(k.b)}</span>
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="hw-empty">
                <p>{mine.length ? 'No other campaigns are on the same days as yours.' : 'Add a campaign to see other campaigns on the same days.'}</p>
              </div>
            )}
          </div>
        </section>

        <section className="hw-card" id="cs-updates" tabIndex={-1} aria-labelledby={`${uid}-u`}>
          <header className="hw-card-head">
            <span className="hw-ic is-purple" aria-hidden="true"><Icon name="NotificationsNone" size={20} /></span>
            <div>
              <h2 id={`${uid}-u`}>
                Updates on campaigns you follow
                {unread > 0 && <span className="cs-new">{unread} new</span>}
              </h2>
            </div>
          </header>
          <div className="hw-body">
            <ul className="hw-list">
              {updates.map((u) => (
                <li key={u.id} className={u.unread ? 'is-unread' : undefined}>
                  <div className="hw-text">
                    <strong>{UPDATE_LABEL[u.kind]} <em>{u.when}</em>{u.unread && <span className="ux-visually-hidden">, new</span>}</strong>
                    <span>{u.text}</span>
                  </div>
                  <a className="hw-go" href={`#/view/country/${u.c.country}`}>
                    View<span className="ux-visually-hidden"> {kindOf(u.c)} in {countryOf(u.c.country).name}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
          {/* Clears the new labels and the bell count; the button always stays. */}
          <footer className="hw-foot">
            <Button variation="secondary" size="medium" label="Mark All as Read" onClick={markAllRead} />
          </footer>
        </section>

      </div>


      <section className="hw-sec hw-box" id="hw-other" tabIndex={-1} aria-labelledby={`${uid}-up`}>
        <div className="hw-sec-head">
          <div>
            <h2 id={`${uid}-up`}>Other organisations’ campaigns {pickC ? `in ${countryOf(pickC).name}` : 'on the calendar'}</h2>
            <p>Running now or starting in the next 3 months.</p>
          </div>
          <Button variation="secondary" size="medium" icon="ChevronRight" isSuffix label="See All Campaigns" className="hw-all-btn"
            ariaLabel={pickC ? `See all campaigns in ${countryOf(pickC).name}` : 'See all campaigns'}
            onClick={() => { sessionStorage.setItem('hcc-leave', '1'); window.location.hash = pickC ? `#/view/country/${pickC}` : '#/view'; }} />
        </div>
        {shownOther.length ? (
          <ul className="hw-cards">
            {shownOther.slice(0, 8).map((c) => {
              const sp = span(c);
              return (
                <li key={c.id}>
                  <CampCard href={`#/view/country/${c.country}`} disease={c.disease} title={kindOf(c)} where={countryOf(c.country).name}
                    start={sp.start} end={sp.end} today={today} sub={orgName(c)} logo={partnerOf(c.partner)?.logo} />
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="hw-card hw-none"><p>No other campaigns in the next 3 months.</p></div>
        )}
      </section>

    </div>
  );
}
