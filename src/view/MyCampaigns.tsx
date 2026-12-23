import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, CSSProperties, FormEvent, MouseEvent as RMouseEvent } from 'react';
import { AlertCard, Button, Dropdown } from '@egovernments/digit-ui-components';
import { LOGO } from '../logo';
import { Icon } from '../components/Icon';
import { COUNTRIES, DISEASES, countryOf, diseaseOf, fmt, fmtRange, toDay, todayDay, type DiseaseKey } from './data';
import { loadMy, nowStamp, platformOf, saveMy, type MyCampaign, type MyData } from '../setup/myStore';
import { PlatformMark } from '../setup/Connect';
import { DEMO_ACCOUNT, LANGUAGES } from '../setup/steps';
import './my.css';

/**
 * The organisation's own page, profile style: who they are, their numbers,
 * then every campaign they have put on the calendar as a card. A card opens
 * its details (editable) and its change log; followers show only as a number.
 */

const routeNew = () => window.location.hash.match(/^#\/my\/new\/(.+)$/)?.[1] ?? '';

// Campaigns from the HCM Console are confirmed before they start.
const statusOf = (c: MyCampaign, today: number) =>
  toDay(c.end) < today ? 'Completed' : toDay(c.start) <= today ? 'Ongoing' : c.platform === 'hcm' ? 'Confirmed' : 'Planned';

const stamp = (iso: string) => {
  const d = new Date(iso);
  const local = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return `${fmt(toDay(local))}, ${d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;
};

const initials = (s: string) => s.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');


export function MyCampaigns() {
  const [data, setData] = useState<MyData>(loadMy);
  const [fresh, setFresh] = useState(routeNew);
  const [ask, setAsk] = useState<{ mode: 'edit' | 'delete'; c: MyCampaign } | null>(null);
  const [edit, setEdit] = useState<{ c: MyCampaign; reason: string } | null>(null);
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

  // The "on the calendar" message goes away by itself after one minute.
  useEffect(() => {
    if (!fresh) return;
    const t = setTimeout(() => { setFresh(''); window.history.replaceState(null, '', '#/my'); }, 60000);
    return () => clearTimeout(t);
  }, [fresh]);

  const { campaigns } = data;
  const newOne = campaigns.find((c) => c.id === fresh);
  const onAsk = (mode: 'edit' | 'delete', c: MyCampaign, el: HTMLElement) => { opener.current = el; setAsk({ mode, c }); };
  const back = () => requestAnimationFrame(() => opener.current?.focus());

  const save = (c: MyCampaign, changes: string[]) => {
    const at = nowStamp();
    const next: MyCampaign = { ...c, log: [...changes.map((what) => ({ at, what })), ...c.log] };
    const d = { ...data, campaigns: data.campaigns.map((x) => (x.id === c.id ? next : x)) };
    setData(d);
    saveMy(d);
    setEdit(null);
    back();
    setToast(`Saved. People on the calendar now see the new details for ${c.name}.`);
  };

  const remove = (c: MyCampaign, why: string) => {
    const gone = { id: c.id, name: c.name, country: c.country, at: nowStamp(), why, log: c.log };
    const d = { ...data, campaigns: data.campaigns.filter((x) => x.id !== c.id), removed: [gone, ...(data.removed || [])] };
    setData(d);
    saveMy(d);
    setAsk(null);
    setToast(`Deleted. ${c.name} is no longer on the calendar${why ? ` (${why.toLowerCase()})` : ''}.`);
    requestAnimationFrame(() => h1.current?.focus());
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
            <p>Every campaign you have put on the calendar. Change or delete a campaign from its row.</p>
          </div>
          <Button label="Add Campaign" variation="primary" size="medium" icon="Add" onClick={() => { window.location.hash = '#/add'; }} />
        </header>
        {newOne && (
          <div className="my-live" role="status">
            <span className="my-live-dot" aria-hidden="true" />
            <div>
              <strong>Your campaign is on the calendar</strong>
              <p>People can now see {newOne.name} on the calendar and follow it for updates.</p>
              {newOne.emailed?.length ? <p>We emailed {newOne.emailed.join(' and ')} about the overlap, so you can plan together.</p> : null}
              <Button className="my-live-go" label="See It on the Calendar" variation="primary" size="medium"
                onClick={() => { sessionStorage.setItem('hcc-leave', '1'); sessionStorage.setItem('hcc-goto', newOne.start); window.location.hash = `#/view/country/${newOne.country}`; }} />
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
                  <div className="my-card" style={{ '--c': d.colour, '--t': d.tint } as CSSProperties}>
                    <span className="my-card-band">
                      <span className="my-card-disease">{[c.disease, ...(c.also ?? [])].map((k) => diseaseOf(k).label).join(', ')}</span>
                      <span className={`my-pill is-${st.toLowerCase()}`}>{st === 'Ongoing' && <i aria-hidden="true" />}{st}</span>
                    </span>
                    <span className="my-card-body">
                      <strong className="my-card-name">{c.name}</strong>
                      <span className="my-card-line">{countryOf(c.country).name} · {fmtRange(toDay(c.start), toDay(c.end))}</span>
                      <span className="my-card-src"><PlatformMark k={c.platform} size={24} /> {c.platform === 'manual' ? 'Added manually' : `From ${pf.name}`}</span>
                      <span className="my-card-fol"><Icon name="Group" size={18} /><strong>{c.followers.length}</strong> {c.followers.length === 1 ? 'person follows this campaign' : 'people follow this campaign'}</span>
                    </span>
                    <span className="my-card-foot">
                      <RowActions c={c} onAsk={onAsk} />
                    </span>
                  </div>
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
                  <th scope="col" className="my-num">Followers</th>
                  <th scope="col"><span className="ux-visually-hidden">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {campaigns.map((c) => {
                  const st = statusOf(c, today);
                  const pf = platformOf(c.platform);
                  return (
                    <tr key={c.id}>
                      <th scope="row">
                        <span className="my-t-name">{c.name}</span>
                        {[c.disease, ...(c.also ?? [])].map((k) => { const x = diseaseOf(k); return <span key={k} className="my-t-dz" style={{ '--c': x.colour, '--t': x.tint } as CSSProperties}>{x.short}</span>; })}
                      </th>
                      <td>{countryOf(c.country).name}</td>
                      <td>{fmtRange(toDay(c.start), toDay(c.end))}</td>
                      <td><span className={`my-pill is-${st.toLowerCase()}`}>{st === 'Ongoing' && <i aria-hidden="true" />}{st}</span></td>
                      <td><span className="my-t-src"><PlatformMark k={c.platform} size={24} />{c.platform === 'manual' ? 'Added manually' : pf.name}</span></td>
                      <td className="my-num">{c.followers.length}</td>
                      <td>
                        <RowActions c={c} onAsk={onAsk} />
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

      {ask && (
        <ReasonDialog mode={ask.mode} name={ask.c.name}
          onCancel={() => { setAsk(null); back(); }}
          onContinue={(why) => {
            const { mode, c } = ask;
            setAsk(null);
            if (mode === 'edit') setEdit({ c, reason: why });
            else remove(c, why);
          }} />
      )}
      {edit && <EditDialog c={edit.c} reason={edit.reason} onCancel={() => { setEdit(null); back(); }} onSave={save} />}
      {toast && <div className="hcal-toast my-toast" role="status">{toast}</div>}
    </div>
  );
}

/* ---------------------------------------------------------------- */

type Draft = { name: string; country: string; disease: DiseaseKey; start: string; end: string; places: string };

/** Edit popup, Studio style: the campaign's details in a form, Cancel + Save Changes. */
function EditDialog({ c, reason, onCancel, onSave }: { c: MyCampaign; reason: string; onCancel: () => void; onSave: (c: MyCampaign, changes: string[]) => void }) {
  const uid = useId();
  const ref = useRef<HTMLDialogElement>(null);
  const [d, setD] = useState<Draft>({ name: c.name, country: c.country, disease: c.disease, start: c.start, end: c.end, places: c.places });
  const [err, setErr] = useState('');
  useEffect(() => {
    const el = ref.current;
    if (el && !el.open) el.showModal();
    el?.querySelector<HTMLInputElement>('input')?.focus();
  }, []);
  const countryOpts = COUNTRIES.map((x) => ({ code: x.code, name: x.name }));
  const diseaseOpts = DISEASES.map((x) => ({ code: x.key, name: x.label }));
  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    if (!d.name.trim() || !d.places.trim() || !d.start || !d.end) return setErr('Fill in every field before saving.');
    if (d.end < d.start) return setErr('The end date must be on or after the start date.');
    const changes: string[] = [];
    if (d.name.trim() !== c.name) changes.push(`Changed the name from “${c.name}” to “${d.name.trim()}”`);
    if (d.country !== c.country) changes.push(`Changed the country from ${countryOf(c.country).name} to ${countryOf(d.country).name}`);
    if (d.disease !== c.disease) changes.push(`Changed the disease from ${diseaseOf(c.disease).label} to ${diseaseOf(d.disease).label}`);
    if (d.start !== c.start) changes.push(`Changed the start date from ${fmt(toDay(c.start))} to ${fmt(toDay(d.start))}`);
    if (d.end !== c.end) changes.push(`Changed the end date from ${fmt(toDay(c.end))} to ${fmt(toDay(d.end))}`);
    if (d.places.trim() !== c.places) changes.push(`Changed the boundaries from ${c.places} to ${d.places.trim()}`);
    if (!changes.length) return onCancel();
    onSave({ ...c, ...d, name: d.name.trim(), places: d.places.trim() }, reason ? [...changes, `Reason: ${reason}`] : changes);
  };
  return (
    <dialog ref={ref} className="rs-dlg ed-dlg" aria-labelledby={`${uid}-t`} onCancel={(e) => { e.preventDefault(); onCancel(); }}>
      <div className="rs-head">
        <h2 id={`${uid}-t`}>Edit {c.name}</h2>
        <button type="button" className="my-x" aria-label="Close" onClick={onCancel}>
          <svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
        </button>
      </div>
      <p className="rs-desc">People on the calendar see the new details as soon as you save.</p>
      <form className="my-form" onSubmit={submit} noValidate>
        {err && <p className="rs-err" role="alert">{err}</p>}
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
        <label htmlFor={`${uid}-p`}>Boundaries</label>
        <input id={`${uid}-p`} className="my-input" value={d.places} onChange={(e) => setD({ ...d, places: e.target.value })} />
        <div className="rs-acts">
          <Button label="Cancel" variation="secondary" size="medium" onClick={onCancel} />
          <Button label="Save Changes" variation="primary" size="medium" onClick={() => submit()} />
        </div>
      </form>
    </dialog>
  );
}

type LogRow = { at: string; id: string; campaign: string; country: string; what: string; why: string };

/** Every change made to your campaigns, newest first. Edits are saved with a "Reason: …" line; it is shown in its own column. */
function logRows(d: MyData): LogRow[] {
  const rows: LogRow[] = [];
  const add = (id: string, campaign: string, country: string, log: { at: string; what: string }[]) => {
    const why = new Map(log.filter((l) => l.what.startsWith('Reason: ')).map((l) => [l.at, l.what.slice(8)]));
    log.filter((l) => !l.what.startsWith('Reason: ')).forEach((l) => rows.push({ at: l.at, id, campaign, country, what: l.what, why: why.get(l.at) || '' }));
  };
  d.campaigns.forEach((c) => add(c.id, c.name, c.country, c.log));
  (d.removed || []).forEach((r) => {
    add(r.id, r.name, r.country, r.log);
    rows.push({ at: r.at, id: r.id, campaign: r.name, country: r.country, what: 'Deleted the campaign. It is no longer on the calendar.', why: r.why });
  });
  return rows.sort((x, y) => (x.at < y.at ? 1 : -1));
}

/** Change Log page: every change to your campaigns in one table. #/changes/<id> opens it for one campaign. */
export function ChangeLogPage() {
  const data = useMemo(loadMy, []);
  const id = decodeURIComponent(window.location.hash.split('/')[2] || '');
  const rows = useMemo(() => logRows(data).filter((r) => !id || r.id === id), [data, id]);
  const name = data.campaigns.find((c) => c.id === id)?.name ?? rows[0]?.campaign ?? '';
  const one = !!id;
  const h1 = useRef<HTMLHeadingElement>(null);
  useEffect(() => { h1.current?.focus(); }, []);
  return (
    <div className="cs-my">
      <main className="my-main">
        <header className="pk-head cs-band my-band cl-band">
          <div>
            <nav className="ac-crumbs" aria-label="Breadcrumb">
              <ol>
                <li><a href="#/home">Home</a></li>
                <li><a href="#/my">My Campaigns</a></li>
                <li><span aria-current="page">Change Log</span></li>
              </ol>
            </nav>
            <h1 ref={h1} tabIndex={-1}>Change Log</h1>
            <p>{one && name ? `Every change made to ${name}, newest first.` : 'Every change you made to your campaigns, newest first.'}</p>
          </div>
        </header>
        {rows.length === 0 ? (
          <div className="my-empty"><p>No changes yet.</p></div>
        ) : (
          <div className="pt-panel tm-panel my-table-wrap">
            <table className="geo-table my-table cl-table">
              <thead>
                <tr>
                  <th scope="col">Date and time</th>
                  {!one && <th scope="col">Campaign</th>}
                  <th scope="col">What changed</th>
                  <th scope="col">Reason</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i}>
                    <td><time dateTime={r.at}>{stamp(r.at)}</time></td>
                    {!one && <td>{r.campaign}</td>}
                    <td>{r.what}</td>
                    <td>{r.why || <span className="cl-none">Not given</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}

/** Where a campaign that came from another system is changed. Prototype addresses: swap in each organisation's own console address. */
const CONSOLE: Partial<Record<MyCampaign['platform'], (c: MyCampaign) => string>> = {
  hcm: () => 'https://unified-demo.digit.org/workbench-ui/employee',
  dhis2: () => 'https://play.dhis2.org',
  commcare: (c) => `https://www.commcarehq.org/a/${encodeURIComponent(c.identifier || '')}/`,
  reveal: () => 'https://revealprecision.com',
};

/** Studio row actions: Delete on the left, Edit on the right. Campaigns added on the calendar are edited here; campaigns from another system are edited in that system. */
function RowActions({ c, onAsk }: { c: MyCampaign; onAsk: (mode: 'edit' | 'delete', c: MyCampaign, el: HTMLElement) => void }) {
  const link = CONSOLE[c.platform];
  const pf = platformOf(c.platform);
  return (
    <span className="dl-acts">
      <Button variation="link" size="small" icon="Delete" label="Delete" ariaLabel={`Delete ${c.name}`} className="dl-del"
        onClick={(e: RMouseEvent<HTMLElement>) => onAsk('delete', c, e.currentTarget)} />
      <span className="dl-right">
        {!link && (
          <Button variation="secondary" size="small" icon="History" label="Change Log" ariaLabel={`Change Log for ${c.name}`} className="dl-pill"
            onClick={() => { window.location.hash = `#/changes/${encodeURIComponent(c.id)}`; }} />
        )}
        {link
          ? <Button variation="secondary" size="small" icon="OpenInNew" label={`Edit in ${pf.name}`} className="dl-pill"
              ariaLabel={`Edit ${c.name} in ${pf.name} (opens in a new tab)`}
              onClick={() => window.open(link(c), '_blank', 'noopener')} />
          : <Button variation="secondary" size="small" icon="Edit" label="Edit" ariaLabel={`Edit ${c.name}`} className="dl-pill"
              onClick={(e: RMouseEvent<HTMLElement>) => onAsk('edit', c, e.currentTarget)} />}
      </span>
    </span>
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
          <p>The details you gave when you joined.</p>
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
            <div><dt>Country</dt><dd>{profile.country ? countryOf(profile.country).name : 'Not given'}</dd></div>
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
  const [found, setFound] = useState<'' | 'Yes' | 'No'>('');
  const [foundErr, setFoundErr] = useState('');
  const together = pick === REASONS[0];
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
    if (together && !found) {
      setFoundErr('Choose Yes or No.');
      ref.current?.querySelector<HTMLInputElement>(`input[name="${uid}-f"]`)?.focus();
      return;
    }
    onContinue(pick === REASONS[2] ? '' : together ? `${pick}. Found the other campaign on DIGIT Campaign Calendar: ${found}` : pick);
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
      {del && (
        <AlertCard variant="warning" label="Before You Delete" className="rs-alert"
          text={`${name} will be taken off the calendar, and off the calendars of people who added ${name} to theirs. People who follow ${name} get one email that says so.`} />
      )}
      <div className="rs-box">
      <fieldset className="rs-opts" aria-invalid={!!err || undefined} aria-describedby={err ? `${uid}-e` : undefined}>
        <legend className="ux-visually-hidden">{del ? 'Reason for deleting' : 'Reason for changing'}</legend>
        {REASONS.map((r) => (
          <label key={r} className={`rs-opt${pick === r ? ' is-on' : ''}`}>
            <input type="radio" name={`${uid}-r`} value={r} checked={pick === r} onChange={() => { setPick(r); setErr(''); setFound(''); setFoundErr(''); }} />
            <span>{r}</span>
          </label>
        ))}
      </fieldset>
      {err && <p className="rs-err" id={`${uid}-e`} role="alert">{err}</p>}
      {together && (
        <fieldset className="rs-follow" aria-invalid={!!foundErr || undefined} aria-describedby={foundErr ? `${uid}-fe` : undefined}>
          <legend>Did you find the other campaign on DIGIT Campaign Calendar?</legend>
          <div className="rs-yn">
            {(['Yes', 'No'] as const).map((v) => (
              <label key={v} className={`rs-opt${found === v ? ' is-on' : ''}`}>
                <input type="radio" name={`${uid}-f`} value={v} checked={found === v} onChange={() => { setFound(v); setFoundErr(''); }} />
                <span>{v}</span>
              </label>
            ))}
          </div>
          {foundErr && <p className="rs-err" id={`${uid}-fe`} role="alert">{foundErr}</p>}
        </fieldset>
      )}
      </div>
      <div className="rs-acts">
        <Button label="Cancel" variation="secondary" size="medium" onClick={onCancel} />
        <Button label={del ? 'Delete Campaign' : 'Continue'} variation="primary" size="medium" onClick={go} />
      </div>
    </dialog>
  );
}
