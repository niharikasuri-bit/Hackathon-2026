import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Button } from '@egovernments/digit-ui-components';
import { Icon } from '../components/Icon';
import { LOGO } from '../logo';
import { loadMy } from '../setup/myStore';
import { CAMPAIGNS, countryOf, fmt, fmtRange, isLive, kindOf, partnerOf, span, toDay, todayDay, type Campaign } from './data';
import { ViewMode } from './ViewMode';
import { Assistant } from './Planner';
import './cal.css';
import './planner.css';
import './shell.css';

/**
 * The signed-in DIGIT Campaign Calendar, in the SaaS console's shell:
 * top bar (organisation, DIGIT logo) and the side nav (Home, My Calendar, Add Campaign).
 * Home is the landing page: a greeting, updates on the campaigns they follow, then the calendar.
 */

export type ShellPage = 'home' | 'my' | 'add';
const NAV: { id: ShellPage; label: string; icon: string; href: string }[] = [
  { id: 'home', label: 'Home', icon: 'Home', href: '#/home' },
  { id: 'my', label: 'My Calendar', icon: 'CalendarToday', href: '#/my' },
  { id: 'add', label: 'Add Campaign', icon: 'Add', href: '#/add' },
];

const initials = (s: string) =>
  s.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('') || 'D';

export function AppShell({ page, children }: { page: ShellPage; children: ReactNode }) {
  const profile = loadMy().profile;
  const org = profile.org.trim() || 'My organisation';
  const unread = useMemo(() => updatesFor().filter((u) => u.unread).length, []);
  return (
    <div className="sh cs">
      <a className="sh-skip" href="#main">Skip to main content</a>
      <header className="sh-top">
        <div className="sh-org">
          {profile.logo ? (
            <img src={profile.logo} alt="" className="sh-org-logo" />
          ) : (
            <span className="sh-org-mark" aria-hidden="true">{initials(org)}</span>
          )}
          <span className="sh-org-name">{org}</span>
        </div>
        <div className="sh-top-end cs-top-end">
          <a className="cs-public-top" href="#/view">
            <Icon name="Public" size={20} />
            <span>View Public Calendar</span>
          </a>
          <a className="cs-bell" href="#/home" aria-label={unread ? `${unread} new updates on campaigns you follow` : 'Updates on campaigns you follow'}
            onClick={() => window.setTimeout(() => document.getElementById('cs-updates')?.focus(), 50)}>
            <Icon name="NotificationsNone" size={22} />
            {unread > 0 && <span className="cs-badge" aria-hidden="true">{unread}</span>}
          </a>
          <img className="sh-digit" src={LOGO} alt="DIGIT" width={528} height={124} />
        </div>
      </header>
      <div className="sh-body">
        <nav className="sh-nav cs-nav" aria-label="Campaign Calendar">
          <ul>
            {NAV.map((n) => (
              <li key={n.id}>
                <a className="sh-nav-item" href={n.href} data-label={n.label} aria-current={page === n.id ? 'page' : undefined}>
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
      <div className={`pl cs-assist is-${page}`}>
        <Assistant country={null}
          notYet="I am not connected yet, so I cannot answer that. For now, use the filters beside the calendar on Home, or open the public calendar to search by country." />
      </div>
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
  if (upcoming[2]) {
    const c = upcoming[2];
    out.push({ id: 'u3', kind: 'new', c, when: '2 days ago', unread: false, text: `${by(c)} added ${kindOf(c)} in ${where(c)}, ${range(c)}.` });
  }
  if (ended[0]) {
    const c = ended[0];
    out.push({ id: 'u4', kind: 'done', c, when: '4 days ago', unread: false, text: `${kindOf(c)} in ${where(c)} by ${by(c)} has finished.` });
  }
  return out;
}

const UPDATE_ICON: Record<Update['kind'], string> = { starts: 'Schedule', changed: 'Edit', new: 'Add', done: 'CheckCircle' };
const UPDATE_LABEL: Record<Update['kind'], string> = { starts: 'Starting soon', changed: 'Dates changed', new: 'New campaign', done: 'Finished' };

/* ---------------- Home ---------------- */

export function CalHome() {
  const uid = useId();
  const h1 = useRef<HTMLHeadingElement>(null);
  const my = loadMy();
  const first = (my.profile.name.trim().split(/\s+/)[0] || 'there');
  const [updates, setUpdates] = useState(updatesFor);
  const unread = updates.filter((u) => u.unread).length;
  const mine = my.campaigns;
  const live = CAMPAIGNS.filter((c) => isLive(c));

  useEffect(() => {
    h1.current?.focus();
  }, []);

  return (
    <div className="lp cs-home">
      <header className="pk-head cs-head">
        <h1 ref={h1} tabIndex={-1}>
          Hi <em>{first}</em>
        </h1>
        <p>See every health campaign on one calendar, add your own, and keep up with the ones you follow.</p>
        <div className="cs-head-cta">
          <Button variation="primary" label="Add Campaign" icon="Add" onClick={() => { window.location.hash = '#/add'; }} />
        </div>
      </header>

      <ul className="cs-stats" aria-label="At a glance">
        <li>
          <span className="cs-stat-ic" aria-hidden="true"><Icon name="CalendarToday" size={22} /></span>
          <strong>{mine.length}</strong>
          <span>Your campaigns</span>
        </li>
        <li>
          <span className="cs-stat-ic" aria-hidden="true"><Icon name="NotificationsNone" size={22} /></span>
          <strong>{updates.length}</strong>
          <span>Campaigns you follow</span>
        </li>
        <li className="is-live">
          <span className="cs-stat-ic" aria-hidden="true"><Icon name="Public" size={22} /></span>
          <strong>{live.length}</strong>
          <span>Campaigns running today</span>
        </li>
      </ul>

      <div className="cs-row">
        <section className="lp-panel cs-updates" aria-labelledby={`${uid}-u`} id="cs-updates" tabIndex={-1}>
          <div className="cs-panel-head">
            <div>
              <h2 id={`${uid}-u`}>
                Updates on campaigns you follow
                {unread > 0 && <span className="cs-new">{unread} new</span>}
              </h2>
              <p>We also email these to you.</p>
            </div>
            {unread > 0 && (
              <Button variation="link" label="Mark All as Read" onClick={() => setUpdates(updates.map((u) => ({ ...u, unread: false })))} />
            )}
          </div>
          <ul className="cs-list">
            {updates.map((u) => (
              <li key={u.id} className={`cs-item is-${u.kind}${u.unread ? ' is-unread' : ''}`}>
                <span className="cs-item-ic" aria-hidden="true"><Icon name={UPDATE_ICON[u.kind]} size={20} /></span>
                <div className="cs-item-text">
                  <p className="cs-item-top">
                    <strong>{UPDATE_LABEL[u.kind]}</strong>
                    <span>{u.when}</span>
                    {u.unread && <span className="ux-visually-hidden">, new</span>}
                  </p>
                  <p>{u.text}</p>
                </div>
                <a className="cs-item-go" href={`#/view/country/${u.c.country}`}>
                  View<span className="ux-visually-hidden"> {kindOf(u.c)} in {countryOf(u.c.country).name}</span>
                  <Icon name="ChevronRight" size={18} />
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section className="lp-panel cs-mine" aria-labelledby={`${uid}-m`}>
          <div className="cs-panel-head">
            <div>
              <h2 id={`${uid}-m`}>Your campaigns</h2>
              <p>What people see from {my.profile.org.trim() || 'your organisation'}.</p>
            </div>
          </div>
          {mine.length ? (
            <ul className="cs-mine-list">
              {mine.slice(0, 3).map((c) => (
                <li key={c.id}>
                  <a href="#/my">
                    <strong>{c.name}</strong>
                    <span>{countryOf(c.country)?.name ?? c.country} · {fmtRange(toDay(c.start), toDay(c.end))}</span>
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <div className="cs-empty">
              <span className="cs-empty-ic" aria-hidden="true"><Icon name="CalendarToday" size={28} /></span>
              <p>You have not added a campaign yet.</p>
            </div>
          )}
          <div className="cs-mine-foot">
            {mine.length > 0 && <Button variation="secondary" label="Open My Calendar" onClick={() => { window.location.hash = '#/my'; }} />}
            <Button variation={mine.length ? 'link' : 'primary'} icon="Add" label="Add Campaign" onClick={() => { window.location.hash = '#/add'; }} />
          </div>
        </section>
      </div>

      <section className="cs-cal pl" aria-labelledby={`${uid}-c`}>
        <ViewMode allCountries onCountry={(code) => { window.location.hash = `#/view/country/${code}`; }}
          heading={
            <div className="cs-cal-head">
              <div>
                <h2 id={`${uid}-c`}>Public calendar</h2>
                <p>Everyone sees this calendar, including the campaigns you add. Choose a campaign to see its details or follow it.</p>
              </div>
              <a className="cs-cal-open" href="#/view">
                Open Full Public Calendar
                <Icon name="ChevronRight" size={18} />
              </a>
            </div>
          } />
      </section>
    </div>
  );
}
