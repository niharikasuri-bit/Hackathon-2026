import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { CSSProperties, FormEvent } from 'react';
import { Button, Dropdown } from '@egovernments/digit-ui-components';
import { LOGO } from '../logo';
import { COUNTRIES, DISEASES, countryOf, diseaseOf, fmt, fmtRange, toDay, todayDay, type DiseaseKey } from './data';
import { loadMy, nowStamp, platformOf, saveMy, type MyCampaign, type MyData } from '../setup/myStore';
import { PlatformMark } from '../setup/Connect';
import './my.css';

/**
 * The organisation's own page, profile style: who they are, their numbers,
 * then every campaign they have put on the calendar as a card. A card opens
 * its details (editable), its followers and its change log.
 */

const routeNew = () => window.location.hash.match(/^#\/my\/new\/(.+)$/)?.[1] ?? '';

const statusOf = (c: MyCampaign, today: number) =>
  toDay(c.end) < today ? 'Completed' : toDay(c.start) <= today ? 'Ongoing' : 'Planned';

const stamp = (iso: string) => {
  const d = new Date(iso);
  const local = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return `${fmt(toDay(local))}, ${d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;
};

const initials = (s: string) => s.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');

type Tab = 'details' | 'followers' | 'log';

export function MyCampaigns() {
  const [data, setData] = useState<MyData>(loadMy);
  const [fresh, setFresh] = useState(routeNew);
  const [open, setOpen] = useState<string | null>(null);
  const [toast, setToast] = useState('');
  const today = useMemo(() => todayDay(), []);
  const h1 = useRef<HTMLHeadingElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  useEffect(() => {
    h1.current?.focus();
  }, []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const { profile, campaigns } = data;
  const followers = new Set(campaigns.flatMap((c) => c.followers.map((f) => f.name))).size;
  const countries = new Set(campaigns.map((c) => c.country)).size;
  const newOne = campaigns.find((c) => c.id === fresh);
  const current = campaigns.find((c) => c.id === open) ?? null;

  const save = (c: MyCampaign, changes: string[]) => {
    const next: MyCampaign = { ...c, log: [...changes.map((what) => ({ at: nowStamp(), what })), ...c.log] };
    const d = { ...data, campaigns: data.campaigns.map((x) => (x.id === c.id ? next : x)) };
    setData(d);
    saveMy(d);
    setToast(`Saved. People on the calendar now see the new details for ${c.name}.`);
  };

  const close = () => {
    setOpen(null);
    requestAnimationFrame(() => opener.current?.focus());
  };

  return (
    <div className="my">
      <header className="my-top">
        <a className="my-brand" href="#/view">
          <img src={LOGO} alt="DIGIT" width={106} height={25} />
          <span className="my-brand-rule" aria-hidden="true" />
          <span className="my-brand-name">Health Campaign Calendar</span>
        </a>
        <Button label="View Calendar" variation="secondary" size="medium" icon="CalendarToday" onClick={() => { window.location.hash = '#/view'; }} />
      </header>

      <main className="my-main">
        {newOne && (
          <div className="my-live" role="status">
            <span className="my-live-dot" aria-hidden="true" />
            <div>
              <strong>Your campaign is live</strong>
              <p>People can now see {newOne.name} on the calendar and follow it for updates.</p>
              {newOne.emailed?.length ? <p>We emailed {newOne.emailed.join(' and ')} about the overlap, so you can plan together.</p> : null}
            </div>
            <button type="button" className="my-live-close" aria-label="Dismiss" onClick={() => { setFresh(''); window.history.replaceState(null, '', '#/my'); }}>
              <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
            </button>
          </div>
        )}

        <section className="my-profile" aria-labelledby="my-h1">
          <span className="my-avatar" aria-hidden="true">
            {profile.logo ? <img src={profile.logo} alt="" /> : initials(profile.org || 'My organisation')}
          </span>
          <div className="my-who">
            <h1 id="my-h1" ref={h1} tabIndex={-1}>{profile.org || 'My organisation'}</h1>
            <p className="my-meta">
              {profile.orgType && <span className="my-type">{profile.orgType}</span>}
              {profile.name && <span>Added by {profile.name}</span>}
            </p>
            <ul className="my-stats" aria-label="Summary">
              <li><b>{campaigns.length}</b> {campaigns.length === 1 ? 'campaign' : 'campaigns'}</li>
              <li><b>{followers}</b> {followers === 1 ? 'follower' : 'followers'}</li>
              <li><b>{countries}</b> {countries === 1 ? 'country' : 'countries'}</li>
            </ul>
          </div>
          <div className="my-actions">
            <Button label="Add Campaign" variation="primary" size="medium" icon="Add" onClick={() => { window.location.hash = '#/add'; }} />
          </div>
        </section>

        <h2 className="my-h2">My Campaigns on DIGIT Calendar</h2>
        {campaigns.length === 0 ? (
          <div className="my-empty">
            <p>You have not added a campaign yet.</p>
            <Button label="Add Campaign" variation="secondary" size="medium" icon="Add" onClick={() => { window.location.hash = '#/add'; }} />
          </div>
        ) : (
          <ul className="my-grid">
            {campaigns.map((c) => {
              const d = diseaseOf(c.disease);
              const st = statusOf(c, today);
              const pf = platformOf(c.platform);
              return (
                <li key={c.id}>
                  <button type="button" className="my-card" style={{ '--c': d.colour, '--t': d.tint } as CSSProperties}
                    onClick={(e) => { opener.current = e.currentTarget; setOpen(c.id); }}>
                    <span className="my-card-band">
                      <span className="my-card-disease">{d.label}</span>
                      <span className={`my-pill is-${st.toLowerCase()}`}>{st === 'Ongoing' && <i aria-hidden="true" />}{st}</span>
                    </span>
                    <span className="my-card-body">
                      <strong className="my-card-name">{c.name}</strong>
                      <span className="my-card-line">{countryOf(c.country).name} · {fmtRange(toDay(c.start), toDay(c.end))}</span>
                      <span className="my-card-line">{c.places}</span>
                      <span className="my-card-src"><PlatformMark k={c.platform} size={24} /> {c.platform === 'manual' ? 'Added by hand' : `From ${pf.name}`}</span>
                    </span>
                    <span className="my-card-foot">
                      <span className="my-faces" aria-hidden="true">
                        {c.followers.slice(0, 3).map((f) => <span key={f.name}>{initials(f.name)}</span>)}
                      </span>
                      <span>{c.followers.length} {c.followers.length === 1 ? 'follower' : 'followers'}</span>
                      <span className="my-card-edits">{c.log.length} {c.log.length === 1 ? 'change' : 'changes'}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </main>

      {current && <Panel c={current} onClose={close} onSave={save} />}
      {toast && <div className="hcal-toast my-toast" role="status">{toast}</div>}
    </div>
  );
}

/* ---------------------------------------------------------------- */

type Draft = { name: string; country: string; disease: DiseaseKey; start: string; end: string; places: string };

function Panel({ c, onClose, onSave }: { c: MyCampaign; onClose: () => void; onSave: (c: MyCampaign, changes: string[]) => void }) {
  const uid = useId();
  const [tab, setTab] = useState<Tab>('details');
  const [editing, setEditing] = useState(false);
  const [d, setD] = useState<Draft>({ name: c.name, country: c.country, disease: c.disease, start: c.start, end: c.end, places: c.places });
  const [err, setErr] = useState('');
  const title = useRef<HTMLHeadingElement>(null);
  const pf = platformOf(c.platform);

  useEffect(() => {
    title.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const countryOpts = COUNTRIES.map((x) => ({ code: x.code, name: x.name }));
  const diseaseOpts = DISEASES.map((x) => ({ code: x.key, name: x.label }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!d.name.trim() || !d.places.trim() || !d.start || !d.end) return setErr('Fill in every field before saving.');
    if (d.end < d.start) return setErr('The end date must be on or after the start date.');
    const changes: string[] = [];
    if (d.name.trim() !== c.name) changes.push(`Changed the name from “${c.name}” to “${d.name.trim()}”`);
    if (d.country !== c.country) changes.push(`Changed the country from ${countryOf(c.country).name} to ${countryOf(d.country).name}`);
    if (d.disease !== c.disease) changes.push(`Changed the disease from ${diseaseOf(c.disease).label} to ${diseaseOf(d.disease).label}`);
    if (d.start !== c.start) changes.push(`Changed the start date from ${fmt(toDay(c.start))} to ${fmt(toDay(d.start))}`);
    if (d.end !== c.end) changes.push(`Changed the end date from ${fmt(toDay(c.end))} to ${fmt(toDay(d.end))}`);
    if (d.places.trim() !== c.places) changes.push(`Changed the districts or regions from ${c.places} to ${d.places.trim()}`);
    setErr('');
    setEditing(false);
    if (changes.length) onSave({ ...c, ...d, name: d.name.trim(), places: d.places.trim() }, changes);
  };

  const rows: [string, string][] = [
    ['Country', countryOf(c.country).name],
    ['Disease', diseaseOf(c.disease).label],
    ['Dates', fmtRange(toDay(c.start), toDay(c.end))],
    ['Districts or regions', c.places],
    ['Added from', c.platform === 'manual' ? 'Added by hand' : pf.name],
    ...(pf.id ? [[pf.id.label, c.identifier] as [string, string]] : []),
  ];

  return (
    <div className="my-scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside className="my-panel" role="dialog" aria-modal="true" aria-labelledby={`${uid}-t`}>
        <div className="my-panel-head">
          <h2 id={`${uid}-t`} ref={title} tabIndex={-1}>{c.name}</h2>
          <button type="button" className="my-x" aria-label="Close" onClick={onClose}>
            <svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
          </button>
        </div>
        <div className="my-tabs" role="tablist" aria-label="Campaign">
          {([['details', 'Details'], ['followers', `Followers (${c.followers.length})`], ['log', `Change log (${c.log.length})`]] as [Tab, string][]).map(([k, l]) => (
            <button key={k} type="button" role="tab" id={`${uid}-tab-${k}`} aria-selected={tab === k} aria-controls={`${uid}-pane`}
              className={tab === k ? 'is-on' : undefined} onClick={() => setTab(k)}>{l}</button>
          ))}
        </div>

        <div className="my-pane" id={`${uid}-pane`} role="tabpanel" aria-labelledby={`${uid}-tab-${tab}`}>
          {tab === 'details' && !editing && (
            <>
              <dl className="my-dl">
                {rows.map(([k, v]) => (<div key={k}><dt>{k}</dt><dd>{v}</dd></div>))}
              </dl>
              <Button label="Edit Details" variation="secondary" size="medium" icon="Edit" onClick={() => setEditing(true)} />
            </>
          )}

          {tab === 'details' && editing && (
            <form className="my-form" onSubmit={submit} noValidate>
              {err && <p className="sf-error" role="alert">{err}</p>}
              <label htmlFor={`${uid}-name`}>Campaign name</label>
              <input id={`${uid}-name`} className="my-input" value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} />
              <div className="my-two">
                <div>
                  <label id={`${uid}-co`}>Country</label>
                  <div aria-labelledby={`${uid}-co`}>
                    <Dropdown option={countryOpts} optionKey="name" selected={countryOpts.find((o) => o.code === d.country)}
                      select={(o: { code: string }) => setD({ ...d, country: o.code })} isSearchable ariaLabel="Country" t={(x: string) => x} />
                  </div>
                </div>
                <div>
                  <label id={`${uid}-di`}>Disease</label>
                  <div aria-labelledby={`${uid}-di`}>
                    <Dropdown option={diseaseOpts} optionKey="name" selected={diseaseOpts.find((o) => o.code === d.disease)}
                      select={(o: { code: DiseaseKey }) => setD({ ...d, disease: o.code })} isSearchable={false} ariaLabel="Disease" t={(x: string) => x} />
                  </div>
                </div>
              </div>
              <div className="my-two">
                <div>
                  <label htmlFor={`${uid}-s`}>Start date</label>
                  <input id={`${uid}-s`} type="date" className="my-input" value={d.start} onChange={(e) => setD({ ...d, start: e.target.value })} />
                </div>
                <div>
                  <label htmlFor={`${uid}-e`}>End date</label>
                  <input id={`${uid}-e`} type="date" className="my-input" value={d.end} min={d.start} onChange={(e) => setD({ ...d, end: e.target.value })} />
                </div>
              </div>
              <label htmlFor={`${uid}-p`}>Districts or regions</label>
              <input id={`${uid}-p`} className="my-input" value={d.places} onChange={(e) => setD({ ...d, places: e.target.value })} />
              <div className="my-form-actions">
                <Button label="Cancel" variation="secondary" size="medium" onClick={() => { setEditing(false); setErr(''); setD({ name: c.name, country: c.country, disease: c.disease, start: c.start, end: c.end, places: c.places }); }} />
                <Button label="Save Changes" variation="primary" size="medium" submit onClick={() => {}} />
              </div>
            </form>
          )}

          {tab === 'followers' && (
            <ul className="my-people">
              {c.followers.map((f) => (
                <li key={f.name}>
                  <span className="my-face" aria-hidden="true">{initials(f.name)}</span>
                  <span className="my-person">
                    <strong>{f.name}</strong>
                    <span>{f.kind} · Following since {fmt(toDay(f.since))}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}

          {tab === 'log' && (
            <ol className="my-log">
              {c.log.map((l, i) => (
                <li key={i}>
                  <span className="my-log-dot" aria-hidden="true" />
                  <span className="my-log-what">{l.what}</span>
                  <time dateTime={l.at}>{stamp(l.at)}</time>
                </li>
              ))}
            </ol>
          )}
        </div>
      </aside>
    </div>
  );
}
