import { useEffect, useId, useRef, useState } from 'react';
import type { ReactNode, RefObject } from 'react';
import { createPortal } from 'react-dom';
import { Button, Dropdown, Stepper, TextInput } from '@egovernments/digit-ui-components';
import { Icon } from '../components/Icon';
import { LOGO } from '../logo';
import { CAMPAIGNS, COUNTRIES, countryOf, diseaseOf, fmtRange, kindOf, partnerOf, toDay, todayDay, type Campaign, type DiseaseKey } from '../view/data';
import '../view/my.css';
import { kidsOf } from './areas';
import {
  CAMPAIGN_TYPES, SAMPLE_FOLLOWERS, loadMy, nowStamp, platformOf, saveMy, typeOf,
  type MyCampaign, type Platform,
} from './myStore';

/**
 * "Add campaign to calendar".
 *  - Start (before the stepper): connect another platform (DHIS2, CommCare, Reveal), upload a CSV or Excel file,
 *    or add details manually. HCM campaigns show up on the calendar on their own.
 *  - Adding manually: the DIGIT stepper, Type → When → Where → Stage, with a "Your campaign" panel beside it.
 *    Stage is skipped when the start date has passed: the campaign shows as Ongoing.
 *  - Review comes after. Publish runs the overlap check; "Publish anyway" emails the other owners once.
 * A prototype: nothing is sent anywhere; the platform lists, file rows and areas are samples.
 */

const BASE = import.meta.env.BASE_URL;
const LOGOS: Partial<Record<Platform, string>> = {
  dhis2: `${BASE}integrations/dhis2.svg`,
  hcm: `${BASE}digit-logo.png`,
  commcare: `${BASE}integrations/commcare.png`,
  reveal: `${BASE}integrations/reveal.png`,
};

/** A platform's mark: its logo where we have one, otherwise its initials on its colour. */
export function PlatformMark({ k, size = 40 }: { k: Platform; size?: number }) {
  const p = platformOf(k);
  const src = LOGOS[k];
  if (src)
    return (
      <span className="cn-mark is-logo" style={{ height: size * 0.75 }} aria-hidden="true">
        <img src={src} alt="" />
      </span>
    );
  return (
    <span className="cn-mark" style={{ width: size, height: size, background: p.tint, color: p.colour, fontSize: size * 0.36 }} aria-hidden="true">
      {k === 'manual' ? <Icon name="Edit" size={size * 0.5} /> : p.mark}
    </span>
  );
}

/* ---------------- sample platform data ---------------- */

type Found = { id: string; name: string; country: string; disease: DiseaseKey; start: string; end: string; places: string };
type Remote = Exclude<Platform, 'manual' | 'file'>;
type SignIn = { key: string; label: string; example?: string; secret?: boolean; type?: string; hint?: string };

const SIGN_IN: Record<Remote, SignIn[]> = {
  hcm: [
    { key: 'url', label: 'HCM Console address', example: 'https://hcm.health.gov.example', type: 'url' },
    { key: 'user', label: 'Username', example: 'campaign.manager' },
    { key: 'password', label: 'Password', secret: true },
  ],
  dhis2: [
    { key: 'url', label: 'DHIS2 server address', example: 'https://dhis2.health.gov.example', type: 'url' },
    { key: 'user', label: 'Username', example: 'calendar-sync' },
    { key: 'password', label: 'Password', secret: true },
  ],
  commcare: [
    { key: 'space', label: 'Project space', example: 'polio-ng-2026', hint: 'The name in your CommCare address: commcarehq.org/a/project-space' },
    { key: 'user', label: 'CommCare email', example: 'name@organisation.org', type: 'email' },
    { key: 'key', label: 'API key', secret: true },
  ],
  reveal: [
    { key: 'url', label: 'Reveal server address', example: 'https://reveal.health.gov.example', type: 'url' },
    { key: 'user', label: 'Username', example: 'plan.manager' },
    { key: 'password', label: 'Password', secret: true },
  ],
};

const FOUND: Record<Exclude<Platform, 'manual'>, Found[]> = {
  hcm: [
    { id: 'CMP-2026-12-01-000118', name: 'Polio vaccination, round 3', country: 'NGA', disease: 'polio', start: '2027-03-20', end: '2027-03-23', places: 'Kano, Borno' },
    { id: 'CMP-2026-11-20-000097', name: 'Bed net distribution', country: 'MOZ', disease: 'malaria', start: '2027-02-02', end: '2027-02-20', places: 'Nampula, Zambezia' },
    { id: 'CMP-2026-10-05-000064', name: 'Seasonal malaria chemoprevention', country: 'BFA', disease: 'malaria', start: '2027-06-01', end: '2027-06-05', places: 'Centre-Nord' },
  ],
  dhis2: [
    { id: 'IpHINAT79UW', name: 'Measles vaccination campaign', country: 'ETH', disease: 'measles', start: '2027-01-11', end: '2027-01-22', places: 'Gambella, Afar' },
    { id: 'uy2gU8kT1jF', name: 'Polio sub-national immunisation days', country: 'KEN', disease: 'polio', start: '2027-02-06', end: '2027-02-09', places: 'Turkana, Garissa' },
  ],
  commcare: [
    { id: 'app-7f3c21', name: 'Vitamin A supplementation', country: 'NER', disease: 'vita', start: '2027-01-25', end: '2027-02-05', places: 'Zinder, Maradi' },
    { id: 'app-19ab04', name: 'Measles outbreak response', country: 'COD', disease: 'measles', start: '2027-01-08', end: '2027-01-21', places: 'Kasai, Kwilu' },
  ],
  reveal: [
    { id: 'PLAN-0042', name: 'Bed net distribution', country: 'MOZ', disease: 'malaria', start: '2027-02-15', end: '2027-03-15', places: 'Tete, Manica' },
  ],
  file: [
    { id: 'Row 2', name: 'Trachoma mass drug administration', country: 'TZA', disease: 'ntd', start: '2027-03-01', end: '2027-03-14', places: 'Dodoma, Singida' },
    { id: 'Row 3', name: 'Vitamin A supplementation', country: 'UGA', disease: 'vita', start: '2027-04-05', end: '2027-04-09', places: 'Karamoja' },
  ],
};

/* ---------------- steps ---------------- */

type StepKey = 'type' | 'when' | 'where' | 'stage';
/** The DIGIT stepper covers the questions when adding details manually. Start comes before it, Review after it. */
const STEPS: { key: StepKey; label: string }[] = [
  { key: 'type', label: 'Type' },
  { key: 'when', label: 'When' },
  { key: 'where', label: 'Where' },
  { key: 'stage', label: 'Stage' },
];

type Ev = { id: number; name: string; start: string; end: string; preset: boolean };
type AreaPick = { path: string[]; checked: boolean };
type Draft = {
  type: string;
  start: string;
  end: string;
  showEvents: boolean;
  events: Ev[];
  country: string;
  areas: AreaPick[];
  stage: '' | 'Planning' | 'All planned';
  name: string;
  contact: string;
  email: string;
  link: string;
  tags: string[];
};
const PRESET_EVENTS = ['Training', 'Delivery', 'Supervision'];
const freshDraft = (contact: string): Draft => ({
  type: '', start: '', end: '', showEvents: false,
  events: PRESET_EVENTS.map((name, i) => ({ id: i + 1, name, start: '', end: '', preset: true })),
  country: '', areas: [], stage: '', name: '', contact, email: '', link: '', tags: [],
});

const dayRange = (a: string, b: string) => fmtRange(toDay(a), toDay(b));
const started = (start: string) => !!start && toDay(start) <= todayDay();
const filledEvents = (d: Draft) => (d.showEvents ? d.events.filter((e) => e.start || e.end || (!e.preset && e.name.trim())) : []);
const level1 = (areas: AreaPick[]) => [...new Set(areas.map((a) => a.path[0]))];

/* ---------------- overlap check ---------------- */

type Mine = { label: string; country: string; disease: DiseaseKey; start: string; end: string; areas: string[] };
type Match = { mine: Mine; other: Campaign; score: number; days: string; areas: string; type: string };

function findMatches(list: Mine[]): Match[] {
  const out: Match[] = [];
  for (const m of list) {
    const a = toDay(m.start);
    const b = toDay(m.end);
    const mineNames = new Set(m.areas.map((x) => x.toLowerCase()));
    for (const c of CAMPAIGNS) {
      if (c.partner === 'mine' || c.country !== m.country) continue;
      let best = 0;
      let bestR = c.rounds[0];
      for (const r of c.rounds) {
        const ov = Math.min(b, toDay(r.end)) - Math.max(a, toDay(r.start)) + 1;
        if (ov > best) {
          best = ov;
          bestR = r;
        }
      }
      if (best <= 0) continue;
      const shared = c.districts.filter((x) => mineNames.has(x.toLowerCase()));
      const sameType = c.disease === m.disease;
      const longest = Math.max(b - a + 1, toDay(bestR.end) - toDay(bestR.start) + 1);
      const areaPart = shared.length ? (30 * shared.length) / Math.min(c.districts.length, Math.max(1, level1Count(m.areas, c.districts))) : 0;
      const score = Math.min(100, Math.round((sameType ? 40 : 0) + (30 * best) / longest + Math.min(30, areaPart)));
      if (score < 50) continue;
      const lo = Math.max(a, toDay(bestR.start));
      const hi = Math.min(b, toDay(bestR.end));
      out.push({
        mine: m,
        other: c,
        score,
        days: `Days: both run on ${fmtRange(lo, hi)} (${best} ${best === 1 ? 'day' : 'days'} in common)`,
        areas: shared.length ? `Areas: both include ${shared.join(', ')}` : 'Areas: no areas in common',
        type: sameType
          ? `Campaign type: both are ${diseaseOf(m.disease).label.toLowerCase()} campaigns`
          : `Campaign type: different (${diseaseOf(c.disease).label} and ${diseaseOf(m.disease).label})`,
      });
    }
  }
  return out.sort((x, y) => y.score - x.score);
}
/** How many of my areas are at the calendar's level (names the calendar knows), at least 1. */
const level1Count = (mine: string[], known: string[]) => Math.max(1, mine.filter((x) => known.some((k) => k.toLowerCase() === x.toLowerCase())).length);

/* ---------------- page ---------------- */

type Screen = 'start' | 'connect' | 'file' | 'type' | 'when' | 'where' | 'stage' | 'review';
type Mode = '' | 'connect' | 'file' | 'manual';
const REMOTES: Remote[] = ['dhis2', 'commcare', 'reveal'];
const MODE_LABEL: Record<Exclude<Mode, ''>, string> = {
  connect: 'Connect another platform',
  file: 'Upload a CSV or Excel file',
  manual: 'Add details manually',
};

/** A labelled DIGIT field: label, a line that says what to enter, the control, then the error. */
function DField({ id, label, desc, error, optional, children }: { id: string; label: string; desc?: string; error?: string; optional?: boolean; children: ReactNode }) {
  return (
    <div className={`ac-field${error ? ' has-error' : ''}`} id={`${id}-wrap`}>
      <label className="ac-label" htmlFor={id}>
        {label}
        {optional && <span className="ac-opt"> (optional)</span>}
      </label>
      {desc && <p className="ac-desc" id={`${id}-desc`}>{desc}</p>}
      {children}
      {error && (
        <p className="ac-err" id={`${id}-error`}>
          <Icon name="Error" size={16} />
          {error}
        </p>
      )}
    </div>
  );
}

type Opt = { code: string; name: string };
const T = (x: string) => x;

export function Connect({ headingRef, onBack }: { headingRef: RefObject<HTMLHeadingElement | null>; onBack: () => void }) {
  const uid = useId();
  const profile = loadMy().profile;
  const [screen, setScreen] = useState<Screen>('start');
  const [mode, setMode] = useState<Mode>('');
  const [d, setD] = useState<Draft>(() => freshDraft(profile.name));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [fromReview, setFromReview] = useState(false);
  // Connect another platform, or a file
  const [remote, setRemote] = useState<'' | Remote>('');
  const [creds, setCreds] = useState<Record<string, string>>({});
  const [fileName, setFileName] = useState('');
  const [find, setFind] = useState<'idle' | 'finding' | 'found' | 'failed'>('idle');
  const [picked, setPicked] = useState<string[]>([]);
  // Where: the area picked, Level 1 down to Level 4
  const [draftPath, setDraftPath] = useState<string[]>([]);
  const [matches, setMatches] = useState<Match[] | null>(null);
  const result = useRef<HTMLParagraphElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const platform: Exclude<Platform, 'manual'> | '' = mode === 'file' ? 'file' : remote;
  const found = platform ? FOUND[platform] : [];
  const skipStage = started(d.start);
  const steps = STEPS.filter((s) => s.key !== 'stage' || !skipStage);
  const stepAt = steps.findIndex((s) => s.key === screen);

  useEffect(() => {
    headingRef.current?.focus();
    window.scrollTo(0, 0);
  }, [screen, headingRef]);

  const set = (patch: Partial<Draft>) => {
    setD((x) => ({ ...x, ...patch }));
    setErrors((x) => ({ ...x, ...Object.fromEntries(Object.keys(patch).map((k) => [k, ''])) }));
  };
  /** Shows the errors and moves focus to the first one. True when there is one. */
  const fail = (e: Record<string, string>) => {
    const bad = Object.fromEntries(Object.entries(e).filter(([, v]) => v));
    setErrors(bad);
    const first = Object.keys(bad)[0];
    if (first)
      window.setTimeout(() => {
        const wrap = document.getElementById(`${uid}-${first}-wrap`);
        const el = (wrap?.querySelector('input:not([type=hidden]), button, [tabindex="0"]') as HTMLElement | null) ?? document.getElementById(`${uid}-${first}`);
        el?.focus();
      }, 0);
    return !!first;
  };
  const go = (s: Screen) => {
    setErrors({});
    setScreen(s);
  };
  const next = () => go(fromReview || stepAt === steps.length - 1 ? 'review' : (steps[stepAt + 1].key as Screen));

  /* ----- connect another platform, or a file ----- */
  const signIn = remote ? SIGN_IN[remote] : [];
  const pickRemote = (k: Remote) => {
    setRemote(k);
    setFind('idle');
    setPicked([]);
    setErrors({});
    setCreds(Object.fromEntries(SIGN_IN[k].map((f) => [f.key, f.secret ? 'example-secret' : f.example ?? ''])));
  };
  const findNow = () => {
    const e: Record<string, string> = {};
    for (const f of signIn) if (!(creds[f.key] ?? '').trim()) e[`c-${f.key}`] = `Enter the ${f.label.toLowerCase()}`;
    if (fail(e)) return;
    setFind('finding');
    setPicked([]);
    // Prototype: finds the sample list unless a value contains "wrong", to show the failure state
    window.setTimeout(() => {
      setFind(Object.values(creds).some((v) => /wrong/i.test(v)) ? 'failed' : 'found');
      window.setTimeout(() => result.current?.focus(), 0);
    }, 900);
  };
  const choose = (m: Exclude<Mode, ''>) => {
    setMode(m);
    setErrors({});
    setFind('idle');
    setPicked([]);
    setFromReview(false);
    if (m === 'connect') setRemote('');
    go(m === 'manual' ? 'type' : m);
  };

  /* ----- continue: check the screen, then move on ----- */
  const onContinue = () => {
    if (screen === 'connect' || screen === 'file') {
      if (screen === 'connect' && !remote) return void fail({ remote: 'Choose the platform' });
      if (find !== 'found') return void fail(screen === 'file' ? { file: 'Choose a CSV or Excel file' } : { find: 'Find your campaigns first' });
      if (!picked.length) return void fail({ picked: 'Choose at least one campaign' });
      return go('review');
    }
    if (screen === 'type') {
      if (fail({ type: d.type ? '' : 'Choose the type of campaign' })) return;
      return next();
    }
    if (screen === 'when') {
      const e: Record<string, string> = {
        start: d.start ? '' : 'Choose a start date',
        end: !d.end ? 'Choose an end date' : d.start && d.end < d.start ? 'The end date must be on or after the start date' : '',
      };
      for (const ev of filledEvents(d)) {
        const k = `ev-${ev.id}`;
        const n = ev.name.trim() || 'this event';
        if (!ev.preset && !ev.name.trim()) e[k] = 'Enter the event name';
        else if (!ev.start || !ev.end) e[k] = `Choose the start and end dates for ${n}`;
        else if (ev.end < ev.start) e[k] = `The end date of ${n} must be on or after its start date`;
        else if (d.start && d.end && (ev.start < d.start || ev.end > d.end)) e[k] = `${n} must fall inside the campaign dates`;
      }
      if (fail(e)) return;
      return next();
    }
    if (screen === 'where') {
      if (fail({ country: d.country ? '' : 'Choose a country', 'lvl-0': d.country && !draftPath.length ? 'Choose the Level 1 area' : '' })) return;
      set({ areas: [{ path: draftPath, checked: true }] });
      return next();
    }
    if (screen === 'stage') {
      if (fail({ stage: d.stage ? '' : 'Choose the stage your campaign is in' })) return;
      return next();
    }
  };

  const onBackStep = () => {
    setErrors({});
    if (screen === 'start') return onBack();
    if (screen === 'connect' || screen === 'file' || screen === 'type') return setScreen('start');
    if (screen === 'review') return setScreen(mode === 'manual' ? (steps[steps.length - 1].key as Screen) : (mode as Screen));
    setFromReview(false);
    setScreen(steps[stepAt - 1].key as Screen);
  };

  /* ----- publish ----- */
  const autoName = () => typeOf(d.type)?.label ?? 'Campaign';
  const mineList = (): Mine[] =>
    mode === 'manual'
      ? [{ label: autoName(), country: d.country, disease: typeOf(d.type)!.disease, start: d.start, end: d.end, areas: [...new Set(d.areas.flatMap((a) => a.path))] }]
      : found
          .filter((f) => picked.includes(f.id))
          .map((f) => ({ label: f.name, country: f.country, disease: f.disease, start: f.start, end: f.end, areas: f.places.split(',').map((x) => x.trim()) }));

  const publish = (force = false) => {
    if (!force) {
      const m = findMatches(mineList());
      if (m.length) return setMatches(m);
    }
    const owners = force && matches ? [...new Set(matches.map((m) => partnerOf(m.other.partner).name))] : [];
    const my = loadMy();
    const stamp = nowStamp();
    const t = Date.now();
    let added: MyCampaign[];
    if (mode !== 'manual' && platform) {
      const from = platformOf(platform).name;
      added = found
        .filter((f) => picked.includes(f.id))
        .map((f, i) => ({
          id: `my-${t + i}`, platform, identifier: f.id, name: f.name, country: f.country, disease: f.disease,
          start: f.start, end: f.end, places: f.places, followers: SAMPLE_FOLLOWERS,
          stage: started(f.start) ? 'Ongoing' : 'All planned',
          source: from,
          areas: f.places.split(',').map((x) => ({ path: [x.trim()], checked: true })),
          emailed: owners.length ? owners : undefined,
          log: [{ at: stamp, what: platform === 'file' ? `Added from ${fileName || 'a file'} (${f.id})` : `Imported from ${from} (${f.id}) and added to the calendar` }],
        }));
    } else {
      const ty = typeOf(d.type)!;
      added = [
        {
          id: `my-${t}`, platform: 'manual', identifier: '', name: autoName(), country: d.country, disease: ty.disease,
          start: d.start, end: d.end, places: level1(d.areas).join(', '), followers: SAMPLE_FOLLOWERS,
          type: d.type, events: filledEvents(d).map(({ name, start, end }) => ({ name: name.trim(), start, end })),
          areas: d.areas, stage: skipStage ? 'Ongoing' : (d.stage as 'Planning' | 'All planned'),
          contact: d.contact || undefined, source: 'Self-reported', emailed: owners.length ? owners : undefined,
          log: [{ at: stamp, what: 'Added to the calendar' }],
        },
      ];
    }
    saveMy({ ...my, campaigns: [...added, ...my.campaigns] });
    window.location.hash = `#/my/new/${added[0].id}`;
  };

  const setEv = (id: number, patch: Partial<Ev>) => {
    setD((x) => ({ ...x, events: x.events.map((e) => (e.id === id ? { ...e, ...patch } : e)) }));
    setErrors((x) => ({ ...x, [`ev-${id}`]: '' }));
  };

  const ty = typeOf(d.type);
  const err = (k: string) => errors[k] || undefined;
  const typeOpts: Opt[] = CAMPAIGN_TYPES.map((x) => ({ code: x.key, name: x.label }));
  const countryOpts: Opt[] = COUNTRIES.map((c) => ({ code: c.code, name: c.name }));

  /** The picked campaigns list, shared by "Connect another platform" and "Upload a CSV or Excel file". */
  const foundList = find === 'found' && (
    <section className="ac-box" aria-labelledby={`${uid}-fh`}>
      <h2 id={`${uid}-fh`}>Choose the campaigns to add</h2>
      <p className="ac-box-lead">Tick each campaign you want on the calendar.</p>
      <div id={`${uid}-picked-wrap`} className="ac-found">
        {err('picked') && (
          <p className="ac-err" id={`${uid}-picked-error`}>
            <Icon name="Error" size={16} />
            {err('picked')}
          </p>
        )}
        {found.map((f) => (
          <label key={f.id} className={`ac-row${picked.includes(f.id) ? ' is-on' : ''}`}>
            <input type="checkbox" checked={picked.includes(f.id)} aria-describedby={err('picked') ? `${uid}-picked-error` : undefined}
              onChange={(e) => { setPicked(e.target.checked ? [...picked, f.id] : picked.filter((x) => x !== f.id)); setErrors({}); }} />
            <span className="ac-row-text">
              <strong>{f.name}</strong>
              <span>
                <Icon name="Public" size={16} />
                {countryOf(f.country)?.name ?? f.country}
                <span aria-hidden="true"> · </span>
                <Icon name="Schedule" size={16} />
                {dayRange(f.start, f.end)}
                <span aria-hidden="true"> · </span>
                <Icon name="LocationOn" size={16} />
                {f.places}
              </span>
            </span>
            <span className="ac-row-id">{f.id}</span>
          </label>
        ))}
      </div>
    </section>
  );

  /* ---------------- screens ---------------- */
  let title = '';
  let lead = '';
  let body: ReactNode = null;

  if (screen === 'start') {
    title = 'How would you like to add your campaign?';
    lead = 'Choose one. You can check everything before it goes on the calendar.';
    body = (
      <ul className="ac-ways">
        <li>
          <button type="button" className="ac-way is-connect" onClick={() => choose('connect')}>
            <span className="ac-way-art" aria-hidden="true">
              {REMOTES.map((k) => <span key={k} className="ac-way-logo"><PlatformMark k={k} size={32} /></span>)}
            </span>
            <span className="ac-way-text">
              <strong>{MODE_LABEL.connect}</strong>
              <span>DHIS2, CommCare or Reveal. Sign in and choose your campaigns.</span>
            </span>
            <span className="ac-way-go" aria-hidden="true"><Icon name="ChevronRight" size={20} /></span>
          </button>
        </li>
        <li>
          <button type="button" className="ac-way is-file" onClick={() => choose('file')}>
            <span className="ac-way-art" aria-hidden="true">
              <span className="ac-way-ic"><Icon name="TableView" size={26} /></span>
            </span>
            <span className="ac-way-text">
              <strong>{MODE_LABEL.file}</strong>
              <span>Add several campaigns at once from a file.</span>
            </span>
            <span className="ac-way-go" aria-hidden="true"><Icon name="ChevronRight" size={20} /></span>
          </button>
        </li>
        <li>
          <button type="button" className="ac-way is-manual" onClick={() => choose('manual')}>
            <span className="ac-way-art" aria-hidden="true">
              <span className="ac-way-ic"><Icon name="Edit" size={26} /></span>
            </span>
            <span className="ac-way-text">
              <strong>{MODE_LABEL.manual}</strong>
              <span>Answer a few questions about your campaign.</span>
            </span>
            <span className="ac-way-go" aria-hidden="true"><Icon name="ChevronRight" size={20} /></span>
          </button>
        </li>
      </ul>
    );
  } else if (screen === 'connect') {
    title = 'Connect another platform';
    lead = 'Choose the platform your campaign runs on and sign in. Then pick the campaigns to add to the calendar.';
    body = (
      <>
        <section className="ac-box" aria-labelledby={`${uid}-ph`}>
          <h2 id={`${uid}-ph`}>Platform</h2>
          <div className="ac-plats" id={`${uid}-remote-wrap`} role="radiogroup" aria-labelledby={`${uid}-ph`}
            aria-describedby={err('remote') ? `${uid}-remote-error` : undefined}>
            {err('remote') && (
              <p className="ac-err" id={`${uid}-remote-error`}>
                <Icon name="Error" size={16} />
                {err('remote')}
              </p>
            )}
            {REMOTES.map((k) => (
              <label key={k} className={`ac-plat${remote === k ? ' is-on' : ''}`}>
                <input type="radio" name={`${uid}-remote`} checked={remote === k} onChange={() => pickRemote(k)} />
                <span className="ac-plat-logo"><PlatformMark k={k} size={36} /></span>
                <span className="ac-plat-text">
                  <strong>{platformOf(k).name}</strong>
                  <span>By {platformOf(k).by}</span>
                </span>
                {remote === k && <span className="ac-plat-tick" aria-hidden="true"><Icon name="Check" size={16} /></span>}
              </label>
            ))}
          </div>
        </section>

        {remote && (
          <section className="ac-box" aria-labelledby={`${uid}-sh`}>
            <h2 id={`${uid}-sh`}>Sign in to {platformOf(remote).name}</h2>
            <p className="ac-box-lead">We only read your campaign names, dates and places.</p>
            <div className="ac-grid">
              {signIn.map((f) => {
                const k = `c-${f.key}`;
                return (
                  <DField key={f.key} id={`${uid}-${k}`} label={f.label} desc={f.hint} error={err(k)}>
                    <TextInput id={`${uid}-${k}`} name={k} type={f.secret ? 'password' : 'text'} value={creds[f.key] ?? ''}
                      placeholder={f.secret ? '' : f.example} ariaLabel={f.label} error={err(k)} errorStyle={!!err(k)}
                      onChange={(e: { target: { value: string } }) => { setCreds({ ...creds, [f.key]: e.target.value }); setFind('idle'); setPicked([]); }} />
                  </DField>
                );
              })}
            </div>
            <div className="cn-find" id={`${uid}-find-wrap`}>
              <Button variation="secondary" icon="Search" label={find === 'finding' ? 'Finding Campaigns…' : 'Find Campaigns'} onClick={() => find !== 'finding' && findNow()} />
              <p ref={result} tabIndex={-1} className={`ig-test${find === 'failed' ? ' is-error' : find === 'found' ? ' is-ok' : ''}`} role="status">
                {find === 'finding' && `Signing in to ${platformOf(remote).name}…`}
                {find === 'found' && `Found ${found.length} campaigns in ${platformOf(remote).name}.`}
                {find === 'failed' && 'We couldn’t sign in. Check the details and try again.'}
              </p>
            </div>
            {err('find') && (
              <p className="ac-err" role="alert">
                <Icon name="Error" size={16} />
                {err('find')}
              </p>
            )}
          </section>
        )}
        {foundList}
      </>
    );
  } else if (screen === 'file') {
    title = 'Upload a CSV or Excel file';
    lead = 'Add several campaigns at once. Each row in the file is one campaign.';
    body = (
      <>
        <section className="ac-box" aria-labelledby={`${uid}-uh`}>
          <h2 id={`${uid}-uh`}>Your file</h2>
          <div className={`ac-drop${err('file') ? ' has-error' : ''}`} id={`${uid}-file-wrap`}>
            <span className="ac-drop-ic" aria-hidden="true"><Icon name="CloudUpload" size={28} /></span>
            <p className="ac-drop-text">
              <strong>{fileName || 'Choose a file from your computer'}</strong>
              <span>Supported file types: CSV, XLSX</span>
            </p>
            <input ref={fileInput} id={`${uid}-file`} aria-label="CSV or Excel file" type="file" accept=".csv,.xlsx,.xls" className="ux-visually-hidden" tabIndex={-1}
              onChange={(e) => {
                const f = e.target.files?.[0];
                setFileName(f?.name ?? '');
                setPicked([]);
                setErrors({});
                if (!f) return setFind('idle');
                setFind('finding');
                // Prototype: shows a sample list for any file
                window.setTimeout(() => {
                  setFind('found');
                  window.setTimeout(() => result.current?.focus(), 0);
                }, 700);
              }} />
            <Button variation="secondary" icon="FileUpload" label={fileName ? 'Choose Another File' : 'Choose File'} onClick={() => fileInput.current?.click()} />
          </div>
          {err('file') && (
            <p className="ac-err" id={`${uid}-file-error`}>
              <Icon name="Error" size={16} />
              {err('file')}
            </p>
          )}
          <p ref={result} tabIndex={-1} className={`ig-test${find === 'found' ? ' is-ok' : ''}`} role="status">
            {find === 'finding' && `Reading ${fileName}…`}
            {find === 'found' && `Found ${found.length} campaigns in ${fileName}.`}
          </p>
        </section>
        {foundList}
      </>
    );
  } else if (screen === 'type') {
    title = 'What type of campaign is it?';
    lead = 'People on the calendar find campaigns by type, so choose the one that fits best.';
    body = (
      <DField id={`${uid}-type`} label="Campaign type" error={err('type')}>
        <Dropdown option={typeOpts} optionKey="name" selected={typeOpts.find((o) => o.code === d.type)} isSearchable
          select={(o: Opt) => set({ type: o.code })} placeholder="Choose a campaign type" ariaLabel="Campaign type" t={T} />
      </DField>
    );
  } else if (screen === 'when') {
    title = 'When does your campaign run?';
    lead = 'Add the first and last day of the campaign. People see these dates on the calendar.';
    body = (
      <>
        <div className="ac-grid">
          {(['start', 'end'] as const).map((k) => (
            <DField key={k} id={`${uid}-${k}`} label={k === 'start' ? 'Start date' : 'End date'} error={err(k)}>
              <TextInput id={`${uid}-${k}`} name={k} type="date" value={d[k]} ariaLabel={k === 'start' ? 'Start date' : 'End date'} error={err(k)} errorStyle={!!err(k)}
                onChange={(e: { target: { value: string } }) => set({ [k]: e.target.value })} />
            </DField>
          ))}
        </div>
        {!d.showEvents ? (
          <Button variation="link" icon="Add" label="Add Campaign Events" className="ac-link" onClick={() => set({ showEvents: true })} />
        ) : (
          <section className="ac-box ac-events" aria-labelledby={`${uid}-evh`}>
            <h2 id={`${uid}-evh`}>Campaign events <span className="ac-opt">(optional)</span></h2>
            <p className="ac-box-lead">Add what happens inside the campaign, like training or delivery. Each event must fall inside the campaign dates.</p>
            <ul>
              {d.events.map((ev) => {
                const k = `ev-${ev.id}`;
                const n = ev.name || 'this event';
                return (
                  <li key={ev.id} className={`ac-ev${err(k) ? ' has-error' : ''}`} id={`${uid}-${k}-wrap`}>
                    <div className="ac-ev-row">
                      {ev.preset ? (
                        <strong className="ac-ev-name">{ev.name}</strong>
                      ) : (
                        <div className="ac-ev-field">
                          <span className="ac-mini">Event name</span>
                          <TextInput id={`${uid}-${k}-name`} name={`${k}-name`} type="text" value={ev.name} placeholder="For example, attendance" ariaLabel="Event name"
                            onChange={(x: { target: { value: string } }) => setEv(ev.id, { name: x.target.value })} />
                        </div>
                      )}
                      {(['start', 'end'] as const).map((w) => (
                        <div key={w} className="ac-ev-field">
                          <span className="ac-mini" aria-hidden="true">{w === 'start' ? 'Start date' : 'End date'}</span>
                          <TextInput id={`${uid}-${k}-${w}`} name={`${k}-${w}`} type="date" value={ev[w]} ariaLabel={`${w === 'start' ? 'Start date' : 'End date'} of ${n}`}
                            onChange={(x: { target: { value: string } }) => setEv(ev.id, { [w]: x.target.value })} />
                        </div>
                      ))}
                      <button type="button" className="ac-x" aria-label={`Remove ${n}`}
                        onClick={() => setD((x) => ({ ...x, events: x.events.filter((y) => y.id !== ev.id) }))}>
                        <Icon name="Delete" size={20} />
                      </button>
                    </div>
                    {err(k) && (
                      <p className="ac-err" id={`${uid}-${k}-error`}>
                        <Icon name="Error" size={16} />
                        {err(k)}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
            <Button variation="link" icon="Add" label="Add Your Own Event" className="ac-link"
              onClick={() => {
                const id = Math.max(0, ...d.events.map((e) => e.id)) + 1;
                setD((x) => ({ ...x, events: [...x.events, { id, name: '', start: '', end: '', preset: false }] }));
                window.setTimeout(() => document.getElementById(`${uid}-ev-${id}-name`)?.focus(), 0);
              }} />
          </section>
        )}
      </>
    );
  } else if (screen === 'where') {
    title = 'Where does your campaign run?';
    lead = 'Choose the country, then go down the levels as far as your campaign reaches. Stop at any level.';
    const levels: { n: number; options: string[] }[] = [];
    const deep = d.country ? kidsOf(d.country, []).some((a) => a.kids?.length) : false;
    if (d.country)
      for (let n = 0; n < (deep ? 4 : 1); n++) {
        const opts = n === 0 || draftPath[n - 1] ? kidsOf(d.country, draftPath.slice(0, n)).map((a) => a.name) : [];
        if (n > 0 && draftPath[n - 1] && !opts.length) break;
        levels.push({ n, options: opts });
      }
    body = (
      <>
        <DField id={`${uid}-country`} label="Country" error={err('country')}>
          <Dropdown option={countryOpts} optionKey="name" selected={countryOpts.find((o) => o.code === d.country)} isSearchable
            select={(o: Opt) => { set({ country: o.code, areas: [] }); setDraftPath([]); }} placeholder="Choose a country" ariaLabel="Country" t={T} />
        </DField>
        {d.country && (
          <section className="ac-box" aria-labelledby={`${uid}-ah`}>
            <h2 id={`${uid}-ah`}>Area in {countryOf(d.country).name}</h2>
            <div className="ac-grid">
              {levels.map(({ n, options }) => {
                const opts: Opt[] = options.map((o) => ({ code: o, name: o }));
                return (
                  <DField key={`${n}-${draftPath.slice(0, n).join('|')}`} id={`${uid}-lvl-${n}`} label={`Level ${n + 1}`} optional={n > 0} error={n === 0 ? err('lvl-0') : undefined}>
                    <Dropdown option={opts} optionKey="name" selected={opts.find((o) => o.code === draftPath[n])} isSearchable disabled={!opts.length}
                      select={(o: Opt) => { setDraftPath([...draftPath.slice(0, n), o.code]); setErrors({}); }}
                      placeholder={opts.length ? `Choose Level ${n + 1}` : `Choose Level ${n} first`} ariaLabel={`Level ${n + 1}`} t={T} />
                  </DField>
                );
              })}
            </div>
            {draftPath.length > 0 && (
              <p className="ac-path">
                <Icon name="LocationOn" size={18} />
                {draftPath.join(' › ')}
              </p>
            )}
          </section>
        )}
      </>
    );
  } else if (screen === 'stage') {
    title = 'What stage is your campaign in?';
    lead = 'This tells people how firm your plans are.';
    body = (
      <fieldset className="ac-stages" id={`${uid}-stage-wrap`} aria-describedby={err('stage') ? `${uid}-stage-error` : undefined}>
        <legend className="ux-visually-hidden">What stage is your campaign in?</legend>
        {err('stage') && (
          <p className="ac-err" id={`${uid}-stage-error`}>
            <Icon name="Error" size={16} />
            {err('stage')}
          </p>
        )}
        {([
          ['Planning', 'Dates or logistics may still change.', 'Schedule'],
          ['All planned', 'Dates and logistics are confirmed.', 'CheckCircle'],
        ] as const).map(([k, desc, icon]) => (
          <label key={k} className={`ac-stage${d.stage === k ? ' is-on' : ''}`}>
            <input type="radio" name={`${uid}-stage`} checked={d.stage === k} onChange={() => set({ stage: k })} />
            <span className="ac-stage-ic" aria-hidden="true"><Icon name={icon} size={24} /></span>
            <span className="ac-stage-text">
              <strong>{k}</strong>
              <span>{desc}</span>
            </span>
            <span className="ac-stage-dot" aria-hidden="true" />
          </label>
        ))}
      </fieldset>
    );
  } else {
    title = 'Review your campaign';
    lead = 'Check your answers. When you publish, we check the calendar for similar campaigns.';
    const evs = filledEvents(d);
    const edit = (s: Screen, what: string) => (
      <button type="button" className="ac-edit"
        onClick={() => {
          setFromReview(s !== 'connect' && s !== 'file');
          go(s);
        }}>
        <Icon name="Edit" size={18} />
        Edit<span className="ux-visually-hidden"> {what}</span>
      </button>
    );
    body =
      mode !== 'manual' && platform ? (
        <section className="ch-sec ac-rev" aria-labelledby={`${uid}-r0`}>
          <div className="ac-rev-head">
            <h2 id={`${uid}-r0`}>From {platform === 'file' ? fileName || 'your file' : platformOf(platform).name}</h2>
            {edit(mode as Screen, 'the campaigns to add')}
          </div>
          <ul className="ac-rev-list">
            {found.filter((f) => picked.includes(f.id)).map((f) => (
              <li key={f.id}>
                <strong>{f.name}</strong>
                <span>{diseaseOf(f.disease).label} · {countryOf(f.country)?.name ?? f.country} · {dayRange(f.start, f.end)}</span>
                <span>{f.places}</span>
                <span className="ac-tag is-info">{started(f.start) ? 'Ongoing' : 'All planned'}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <>
          <RevSec id={`${uid}-r1`} title="Type" action={edit('type', 'campaign type')}>
            <Row k="Campaign type" v={ty?.label} />
          </RevSec>
          <RevSec id={`${uid}-r2`} title="When" action={edit('when', 'dates')}>
            <Row k="Dates" v={d.start && d.end ? dayRange(d.start, d.end) : ''} />
            {evs.length > 0 && <Row k="Events" v={<ul className="ac-plain">{evs.map((e) => <li key={e.id}>{e.name}: {dayRange(e.start, e.end)}</li>)}</ul>} />}
          </RevSec>
          <RevSec id={`${uid}-r3`} title="Where" action={edit('where', 'area')}>
            <Row k="Country" v={d.country ? countryOf(d.country).name : ''} />
            <Row k="Area" v={d.areas.map((a) => a.path.join(' › ')).join(', ')} />
          </RevSec>
          <RevSec id={`${uid}-r4`} title="Stage" action={skipStage ? null : edit('stage', 'stage')}>
            <Row k="Stage" v={skipStage ? 'Ongoing (the start date has passed)' : d.stage} />
          </RevSec>
        </>
      );
  }

  /* ----- "Your campaign" panel: what has been answered so far ----- */
  const evCount = filledEvents(d).length;
  const summary: { key: Screen; label: string; icon: string; value: string }[] = [
    { key: 'type', label: 'Type', icon: 'List', value: ty?.label ?? '' },
    { key: 'when', label: 'When', icon: 'Schedule', value: d.start && d.end ? `${dayRange(d.start, d.end)}${evCount ? ` · ${evCount} ${evCount === 1 ? 'event' : 'events'}` : ''}` : '' },
    {
      key: 'where', label: 'Where', icon: 'LocationOn',
      value: d.country ? [countryOf(d.country).name, ...(screen === 'where' ? draftPath : d.areas[0]?.path ?? [])].join(' › ') : '',
    },
    { key: 'stage', label: 'Stage', icon: 'CheckCircle', value: skipStage && d.start ? 'Ongoing' : d.stage },
  ];

  return (
    <div className="my cn">
      <header className="my-top">
        <a className="my-brand" href="#/view">
          <img src={LOGO} alt="DIGIT" width={106} height={25} />
          <span className="my-brand-rule" aria-hidden="true" />
          <span className="my-brand-name">Health Campaign Calendar</span>
        </a>
      </header>

      <main className="my-main cn-main ac">
        <div className="ac-context">
          <p className="ac-eyebrow">Add Campaign to Calendar</p>
          {mode && screen !== 'start' && (
            <p className="ac-way-now">
              <span>{MODE_LABEL[mode]}</span>
              <button type="button" className="ac-edit" onClick={() => go('start')}>
                Change<span className="ux-visually-hidden"> how you add your campaign</span>
              </button>
            </p>
          )}
        </div>
        <div className={`ac-layout${mode === 'manual' && screen !== 'start' ? ' has-side' : ''}`}>
          <section className="cg ac-card" aria-labelledby={`${uid}-h`}>
            {mode === 'manual' && stepAt >= 0 && (
              <Stepper
                className="ac-stepper"
                customSteps={Object.fromEntries(steps.map((s, i) => [i, s.label]))}
                totalSteps={steps.length}
                currentStep={stepAt + 1}
                onStepClick={(i: number) => {
                  // Only finished steps can be opened again
                  if (i >= stepAt) return;
                  go(steps[i].key as Screen);
                }}
              />
            )}
            <h1 id={`${uid}-h`} ref={headingRef} tabIndex={-1}>{title}</h1>
            {lead && <p className="ac-lead">{lead}</p>}
            <form noValidate className="ac-form" onSubmit={(e) => e.preventDefault()}>
              {body}
            </form>
          </section>
          {mode === 'manual' && screen !== 'start' && (
            <aside className="ac-side" aria-labelledby={`${uid}-sum`}>
              <h2 id={`${uid}-sum`}>Your campaign</h2>
              <ul>
                {summary.map((s) => (
                  <li key={s.key} className={`${s.value ? 'is-done' : ''}${screen === s.key ? ' is-now' : ''}`}>
                    <span className="ac-side-ic" aria-hidden="true"><Icon name={s.value ? 'CheckCircle' : s.icon} size={20} /></span>
                    <span className="ac-side-text">
                      <span className="ac-side-k">{s.label}</span>
                      <span className="ac-side-v">{s.value || 'Not added yet'}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </aside>
          )}
        </div>
        <footer className="cg-bar cn-bar">
          <Button variation="secondary" icon="ArrowBack" label="Back" onClick={onBackStep} />
          <div className="cg-bar-end">
            {screen === 'start' ? null : screen === 'review' ? (
              <Button variation="primary" label="Publish" onClick={() => publish()} />
            ) : (
              <Button variation="primary" label={fromReview ? 'Back to Review' : 'Continue'} onClick={onContinue} />
            )}
          </div>
        </footer>
      </main>

      {matches && <MatchAlert matches={matches} onEdit={() => setMatches(null)} onPublish={() => publish(true)} />}
    </div>
  );
}


function RevSec({ id, title, action, children }: { id: string; title: string; action: ReactNode; children: ReactNode }) {
  return (
    <section className="ch-sec ac-rev" aria-labelledby={id}>
      <div className="ac-rev-head">
        <h2 id={id}>{title}</h2>
        {action}
      </div>
      <dl className="ac-dl">{children}</dl>
    </section>
  );
}
function Row({ k, v }: { k: string; v: ReactNode }) {
  return (
    <div>
      <dt>{k}</dt>
      <dd>{v || '—'}</dd>
    </div>
  );
}

/** The overlap alert, in the settlement app's alert style: red triangle, teal title, stacked buttons. */
function MatchAlert({ matches, onEdit, onPublish }: { matches: Match[]; onEdit: () => void; onPublish: () => void }) {
  const uid = useId();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  const twice = matches[0].score >= 95;
  const shown = matches.slice(0, 3);
  return createPortal(
    <dialog ref={ref} className="ac-alert" aria-labelledby={`${uid}-h`} aria-describedby={`${uid}-d`}
      onCancel={(e) => { e.preventDefault(); onEdit(); }}>
      <button type="button" className="ac-alert-x" aria-label="Close" onClick={onEdit}>
        <Icon name="Close" size={20} />
      </button>
      <svg className="ac-alert-icon" viewBox="0 0 48 44" aria-hidden="true">
        <path d="M24 1 47 43H1z" fill="#B91900" />
        <path d="M24 15v14" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" />
        <circle cx="24" cy="36" r="2.6" fill="#fff" />
      </svg>
      <h2 id={`${uid}-h`} className="ac-alert-title">A similar campaign is already on the calendar</h2>
      <div id={`${uid}-d`} className="ac-alert-body">
        {twice && <p className="ac-alert-twice">This looks like the same campaign added twice.</p>}
        <ul className="ac-alert-list">
          {shown.map((m) => (
            <li key={`${m.mine.label}-${m.other.id}`}>
              <span className={`ac-tag ${m.score >= 80 ? 'is-strong' : 'is-info'}`}>{m.score >= 80 ? 'Strong' : 'Possible'} match ({m.score}%)</span>
              <strong>{kindOf(m.other)} by {partnerOf(m.other.partner).name}</strong>
              <ul>
                <li>{m.days}</li>
                <li>{m.areas}</li>
                <li>{m.type}</li>
              </ul>
            </li>
          ))}
        </ul>
        {matches.length > shown.length && <p className="ac-alert-more">And {matches.length - shown.length} more.</p>}
        <p className="ac-alert-tip">You may like to contact them and work together, or run one after the other.</p>
      </div>
      <div className="ac-alert-actions">
        <Button variation="primary" label="Go back and edit" onClick={onEdit} />
        <Button variation="secondary" label="Publish anyway" onClick={onPublish} />
      </div>
    </dialog>,
    document.body,
  );
}
