import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, CSSProperties, FormEvent } from 'react';
import { Button, Dropdown } from '@egovernments/digit-ui-components';
import { LOGO } from '../logo';
import { Icon } from '../components/Icon';
import { COUNTRIES, DISEASES, countryOf, diseaseOf, fmt, fmtRange, toDay, todayDay, type DiseaseKey } from './data';
import { loadMy, nowStamp, platformOf, saveMy, type MyCampaign, type MyData } from '../setup/myStore';
import { PlatformMark } from '../setup/Connect';
import { DEMO_ACCOUNT, LANGUAGES, USE_OPTIONS } from '../setup/steps';
import './my.css';

/**
 * The organisation's own page, profile style: who they are, their numbers,
 * then every campaign they have put on the calendar as a card. A card opens
 * its details (editable) and its change log; followers show only as a number.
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

type Tab = 'details' | 'log';

export function MyCampaigns() {
  const [data, setData] = useState<MyData>(loadMy);
  const [fresh, setFresh] = useState(routeNew);
  const [open, setOpen] = useState<string | null>(null);
  const [layout, setLayout] = useState<'list' | 'cards'>('list');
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

  const { campaigns } = data;
  const newOne = campaigns.find((c) => c.id === fresh);
  const current = campaigns.find((c) => c.id === open) ?? null;

  const save = (c: MyCampaign, changes: string[]) => {
    const next: MyCampaign = { ...c, log: [...changes.map((what) => ({ at: nowStamp(), what })), ...c.log] };
    const d = { ...data, campaigns: data.campaigns.map((x) => (x.id === c.id ? next : x)) };
    setData(d);
    saveMy(d);
    setToast(`Saved. People on the calendar now see the new details for ${c.name}.`);
  };

  const remove = (c: MyCampaign, why: string) => {
    const d = { ...data, campaigns: data.campaigns.filter((x) => x.id !== c.id) };
    setData(d);
    saveMy(d);
    setOpen(null);
    setToast(`Deleted. ${c.name} is no longer on the calendar${why ? ` (${why.toLowerCase()})` : ''}.`);
    requestAnimationFrame(() => h1.current?.focus());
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
        <header className="pk-head cs-band my-band">
          <div>
            <h1 ref={h1} tabIndex={-1}>My Campaigns</h1>
            <p>Every campaign you have put on the calendar. Open a campaign to change its details or see what changed.</p>
          </div>
          <Button label="Add Campaign" variation="primary" size="medium" icon="Add" onClick={() => { window.location.hash = '#/add'; }} />
        </header>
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


        <div className="my-h2-row">
          <h2 className="my-h2">Campaigns on the calendar</h2>
          <span className="my-count">{campaigns.length} {campaigns.length === 1 ? 'campaign' : 'campaigns'}</span>
          {campaigns.length > 0 && (
            <div className="my-views" role="group" aria-label="Show campaigns as">
              <button type="button" aria-pressed={layout === 'list'} onClick={() => setLayout('list')}><Icon name="List" size={18} />List</button>
              <button type="button" aria-pressed={layout === 'cards'} onClick={() => setLayout('cards')}><Icon name="GridView" size={18} />Cards</button>
            </div>
          )}
        </div>
        {campaigns.length === 0 ? (
          <div className="my-empty">
            <p>You have not added a campaign yet.</p>
            <Button label="Add Campaign" variation="secondary" size="medium" icon="Add" onClick={() => { window.location.hash = '#/add'; }} />
          </div>
        ) : (
          layout === 'cards' ? (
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
                      <span className="my-card-src"><PlatformMark k={c.platform} size={24} /> {c.platform === 'manual' ? 'Added manually' : `From ${pf.name}`}</span>
                    </span>
                    <span className="my-card-foot">
                      <span>{c.followers.length} {c.followers.length === 1 ? 'follower' : 'followers'}</span>
                      <span className="my-card-edits">{c.log.length} {c.log.length === 1 ? 'change' : 'changes'}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          ) : (
          <div className="pt-panel tm-panel my-table-wrap">
            <table className="geo-table my-table">
              <thead>
                <tr>
                  <th scope="col">Campaign</th>
                  <th scope="col">Country</th>
                  <th scope="col">Dates</th>
                  <th scope="col">Status</th>
                  <th scope="col">Added through</th>
                  <th scope="col">Followers</th>
                  <th scope="col"><span className="ux-visually-hidden">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {campaigns.map((c) => {
                  const d = diseaseOf(c.disease);
                  const st = statusOf(c, today);
                  const pf = platformOf(c.platform);
                  return (
                    <tr key={c.id}>
                      <th scope="row">
                        <span className="my-t-name">{c.name}</span>
                        <span className="my-t-dz" style={{ '--c': d.colour, '--t': d.tint } as CSSProperties}>{d.short}</span>
                      </th>
                      <td>{countryOf(c.country).name}{c.places ? <span className="my-t-sub">{c.places}</span> : null}</td>
                      <td>{fmtRange(toDay(c.start), toDay(c.end))}</td>
                      <td><span className={`my-pill is-${st.toLowerCase()}`}>{st === 'Ongoing' && <i aria-hidden="true" />}{st}</span></td>
                      <td><span className="my-t-src"><PlatformMark k={c.platform} size={24} />{c.platform === 'manual' ? 'Added manually' : pf.name}</span></td>
                      <td>{c.followers.length}</td>
                      <td>
                        <div className="geo-row-actions">
                          <Button variation="secondary" label="View Details" size="medium"
                            onClick={(e: React.MouseEvent<HTMLElement>) => { opener.current = e.currentTarget as HTMLElement; setOpen(c.id); }} />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          )
        )}
      </main>

      {current && <Panel c={current} onClose={close} onSave={save} onDelete={remove} />}
      {toast && <div className="hcal-toast my-toast" role="status">{toast}</div>}
    </div>
  );
}

/* ---------------------------------------------------------------- */

type Draft = { name: string; country: string; disease: DiseaseKey; start: string; end: string; places: string };

function Panel({ c, onClose, onSave, onDelete }: { c: MyCampaign; onClose: () => void; onSave: (c: MyCampaign, changes: string[]) => void; onDelete: (c: MyCampaign, reason: string) => void }) {
  const uid = useId();
  const [tab, setTab] = useState<Tab>('details');
  const [editing, setEditing] = useState(false);
  const [ask, setAsk] = useState<'edit' | 'delete' | null>(null);
  const [reason, setReason] = useState('');
  const [d, setD] = useState<Draft>({ name: c.name, country: c.country, disease: c.disease, start: c.start, end: c.end, places: c.places });
  const [err, setErr] = useState('');
  const title = useRef<HTMLHeadingElement>(null);
  const pf = platformOf(c.platform);

  useEffect(() => {
    title.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !document.querySelector('dialog[open]') && onClose();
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
    if (changes.length) onSave({ ...c, ...d, name: d.name.trim(), places: d.places.trim() }, reason ? [...changes, `Reason: ${reason}`] : changes);
  };

  const rows: [string, string][] = [
    ['Country', countryOf(c.country).name],
    ['Disease', diseaseOf(c.disease).label],
    ['Dates', fmtRange(toDay(c.start), toDay(c.end))],
    ['Districts or regions', c.places],
    ['Added from', c.platform === 'manual' ? 'Added manually' : pf.name],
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
          {([['details', 'Details'], ['log', `Change log (${c.log.length})`]] as [Tab, string][]).map(([k, l]) => (
            <button key={k} type="button" role="tab" id={`${uid}-tab-${k}`} aria-selected={tab === k} aria-controls={`${uid}-pane`}
              className={tab === k ? 'is-on' : undefined} onClick={() => setTab(k)}>{l}</button>
          ))}
        </div>

        {ask && (
          <ReasonDialog mode={ask} name={c.name}
            onCancel={() => setAsk(null)}
            onContinue={(why) => {
              const m = ask;
              setAsk(null);
              if (m === 'edit') { setReason(why); setEditing(true); }
              else onDelete(c, why);
            }} />
        )}
        <div className="my-pane" id={`${uid}-pane`} role="tabpanel" aria-labelledby={`${uid}-tab-${tab}`}>
          {tab === 'details' && !editing && (
            <>
              <dl className="my-dl">
                {rows.map(([k, v]) => (<div key={k}><dt>{k}</dt><dd>{v}</dd></div>))}
              </dl>
              <div className="my-detail-actions">
                <Button label="Edit Details" variation="secondary" size="medium" icon="Edit" onClick={() => setAsk('edit')} />
                <Button label="Delete Campaign" variation="link" size="medium" icon="Delete" className="my-delete" onClick={() => setAsk('delete')} />
              </div>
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

/* ---------------------------------------------------------------- */

/** Your profile: the organisation people see on the calendar, and its logo. */
export function ProfilePage() {
  const [data, setData] = useState<MyData>(loadMy);
  const [toast, setToast] = useState('');
  const h1 = useRef<HTMLHeadingElement>(null);
  const logoIn = useRef<HTMLInputElement>(null);
  const { profile } = data;
  useEffect(() => { h1.current?.focus(); }, []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 4000);
    return () => clearTimeout(t);
  }, [toast]);
  const changeLogo = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      const d = { ...data, profile: { ...data.profile, logo: String(r.result) } };
      setData(d);
      saveMy(d);
      window.dispatchEvent(new Event('hcc-my-change'));
      setToast('Logo changed. People on the calendar now see your new logo.');
    };
    r.readAsDataURL(f);
  };
  return (
    <div className="my">
      <main className="my-main">
        <header className="pk-head cs-band">
          <h1 ref={h1} tabIndex={-1}>My Profile</h1>
          <p>The details you gave when you joined. People see your organisation and logo next to every campaign you add. You can change the logo here.</p>
        </header>
        <section className="my-profile" aria-labelledby="pf-org">
          <div className="my-avatar-wrap">
            <span className="my-avatar" aria-hidden="true">
              {profile.logo ? <img src={profile.logo} alt="" /> : initials(profile.org || 'My organisation')}
            </span>
            <input ref={logoIn} type="file" accept="image/*" hidden aria-label="Organisation logo" onChange={changeLogo} />
            <Button label={profile.logo ? 'Change Logo' : 'Add Logo'} variation="link" size="small" icon="Edit" onClick={() => logoIn.current?.click()} />
          </div>
          <div className="my-who">
            <h2 id="pf-org" className="my-org">{profile.org || 'My organisation'}</h2>
            <p className="my-meta">
              {profile.orgType && <span className="my-type">{profile.orgType}</span>}
            </p>
          </div>
        </section>
        <section className="pf-details" aria-labelledby="pf-d">
          <h2 id="pf-d">Your details</h2>
          <dl>
            <div><dt>Organisation name</dt><dd>{profile.org || 'Not given'}</dd></div>
            <div><dt>Type of organisation</dt><dd>{profile.orgType || 'Not given'}</dd></div>
            <div><dt>Your name</dt><dd>{profile.name || 'Not given'}</dd></div>
            <div><dt>Email</dt><dd>{profile.email || DEMO_ACCOUNT.email}</dd></div>
            <div><dt>Language</dt><dd>{LANGUAGES.find((l) => l.value === (profile.language || 'en'))?.label}</dd></div>
            <div><dt>What you use the calendar for</dt><dd>{profile.uses?.length ? profile.uses.map((u) => USE_OPTIONS.find((o) => o.value === u)?.label ?? u).join(', ') : 'Not given'}</dd></div>
          </dl>
        </section>
      </main>
      {toast && <div className="hcal-toast my-toast" role="status">{toast}</div>}
    </div>
  );
}

/* ---------------------------------------------------------------- */

const REASONS = ['Delivering it together with another campaign', 'Our plans changed', 'I do not wish to answer'];

/** Studio-style popup: why are you changing or deleting this campaign. One answer is needed; "I do not wish to answer" is one of them. */
function ReasonDialog({ mode, name, onCancel, onContinue }: { mode: 'edit' | 'delete'; name: string; onCancel: () => void; onContinue: (why: string) => void }) {
  const uid = useId();
  const ref = useRef<HTMLDialogElement>(null);
  const [pick, setPick] = useState('');
  const [err, setErr] = useState('');
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    d?.querySelector<HTMLInputElement>('input')?.focus();
  }, []);
  const go = () => {
    if (!pick) {
      setErr('Choose an answer. You can choose “I do not wish to answer”.');
      ref.current?.querySelector<HTMLInputElement>('input')?.focus();
      return;
    }
    onContinue(pick === REASONS[2] ? '' : pick);
  };
  const del = mode === 'delete';
  return (
    <dialog ref={ref} className="rs-dlg" aria-labelledby={`${uid}-t`} aria-describedby={`${uid}-d`}
      onCancel={(e) => { e.preventDefault(); onCancel(); }}>
      <div className="rs-head">
        <h2 id={`${uid}-t`}>{del ? 'Why are you deleting this campaign?' : 'Why are you changing this campaign?'}</h2>
        <button type="button" className="my-x" aria-label="Close" onClick={onCancel}>
          <svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
        </button>
      </div>
      <p className="rs-desc" id={`${uid}-d`}>Your answer helps people who follow <strong>{name}</strong> understand the change.</p>
      <fieldset className="rs-opts" aria-invalid={!!err || undefined} aria-describedby={err ? `${uid}-e` : undefined}>
        <legend className="ux-visually-hidden">{del ? 'Reason for deleting' : 'Reason for changing'}</legend>
        {REASONS.map((r) => (
          <label key={r} className={`rs-opt${pick === r ? ' is-on' : ''}`}>
            <input type="radio" name={`${uid}-r`} value={r} checked={pick === r} onChange={() => { setPick(r); setErr(''); }} />
            <span>{r}</span>
          </label>
        ))}
      </fieldset>
      {err && <p className="rs-err" id={`${uid}-e`} role="alert">{err}</p>}
      {del && (
        <div className="rs-note">
          <Icon name="Warning" size={20} />
          <p><strong>{name}</strong> will be taken off the calendar. People who follow it get one email that says so.</p>
        </div>
      )}
      <div className="rs-acts">
        <Button label="Cancel" variation="secondary" size="medium" onClick={onCancel} />
        <Button label={del ? 'Delete Campaign' : 'Continue'} variation="primary" size="medium" onClick={go} />
      </div>
    </dialog>
  );
}
