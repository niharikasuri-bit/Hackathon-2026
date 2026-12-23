import { useEffect, useId, useRef, useState } from 'react';
import type { CSSProperties, ReactNode, RefObject } from 'react';
import { createPortal } from 'react-dom';
import { AlertCard, Button, Dropdown, MultiSelectDropdown, PopUp, Stepper, Tag, TextInput } from '@egovernments/digit-ui-components';
import { Icon } from '../components/Icon';
import { LOGO } from '../logo';
import { CAMPAIGNS, COUNTRIES, DISEASES, countryOf, diseaseOf, fmtRange, kindOf, partnerOf, toDay, todayDay, type Campaign, type DiseaseKey } from '../view/data';
import '../view/my.css';
import { kidsOf } from './areas';
import { DiseaseIcon } from '../view/icons';
import { Req } from '../lib/Req';
import {
  CAMPAIGN_TYPES, loadMy, nowStamp, platformOf, saveMy, typeOf,
  type MyCampaign, type Platform,
} from './myStore';

/**
 * "Add campaign to calendar".
 *  - Start (before the stepper): connect another platform (DHIS2, CommCare, Reveal), upload a CSV or Excel file,
 *    or add details manually. HCM campaigns show up on the calendar on their own.
 *  - Adding manually: the DIGIT stepper, Type → When → Where → Stage, with a "Your campaign" panel beside it.
 *    Stage is skipped when the start date has passed: the campaign shows as Ongoing.
 *  - Review comes after. Publish runs the overlap check; "Skip and Add My Campaign" emails the other owners once.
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
  disease: DiseaseKey | '';
  type: string;
  /** Co-delivered campaign: the other diseases, after the first, and the campaign type for each. */
  also: DiseaseKey[];
  alsoType: Record<string, string>;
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
const PRESET_EVENTS = ['Planning and Setup', 'Training', 'Delivery'];
const freshDraft = (contact: string): Draft => ({
  disease: '', type: '', also: [], alsoType: {}, start: '', end: '', showEvents: false,
  events: PRESET_EVENTS.map((name, i) => ({ id: i + 1, name, start: '', end: '', preset: true })),
  country: '', areas: [], stage: '', name: '', contact, email: '', link: '', tags: [],
});

const dayRange = (a: string, b: string) => fmtRange(toDay(a), toDay(b));
const started = (start: string) => !!start && toDay(start) <= todayDay();
const filledEvents = (d: Draft) => (d.showEvents ? d.events.filter((e) => e.start || e.end || (!e.preset && e.name.trim())) : []);
const level1 = (areas: AreaPick[]) => [...new Set(areas.map((a) => a.path[0]))];
/* Where: each level is a multiselect. A pick is the full path, joined with this mark, so names under different parents stay apart. */
const SEP = ' › ';
/** The deepest picks: a pick with nothing picked under it. */
const deepest = (picks: string[][]) => picks.flat().filter((k) => !picks.flat().some((x) => x.startsWith(k + SEP)));

/* ---------------- overlap check ---------------- */

type Rank = 0 | 1 | 2; // 0 still being planned, 1 confirmed, 2 ongoing
type Where = 'HCM' | 'calendar' | 'own';
type Mine = { label: string; country: string; disease: DiseaseKey; diseases: DiseaseKey[]; start: string; end: string; areas: string[]; rank: Rank; where: Where };
type Match = { mine: Mine; other: Campaign; score: number; days: string; areas: string; type: string; common: number; range: string; shared: string[]; sameType: boolean; mineRange: string; theirRange: string };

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
      // Same disease: any disease of a co-delivered campaign counts.
      const sameType = m.diseases.includes(c.disease) || (c.also ?? []).some((x) => m.diseases.includes(x));
      const longest = Math.max(b - a + 1, toDay(bestR.end) - toDay(bestR.start) + 1);
      const areaPart = shared.length ? (30 * shared.length) / Math.min(c.districts.length, Math.max(1, level1Count(m.areas, c.districts))) : 0;
      const score = Math.min(100, Math.round((sameType ? 40 : 0) + (30 * best) / longest + Math.min(30, areaPart)));
      // Sheet rule: campaigns in different boundaries are never flagged; the cut-off is 60%.
      if (!shared.length || score < 60) continue;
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
        common: best, range: fmtRange(lo, hi), shared, sameType, mineRange: fmtRange(a, b), theirRange: fmtRange(toDay(bestR.start), toDay(bestR.end)),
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
        {optional ? <span className="ac-opt"> (optional)</span> : <Req />}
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
  // Start: tick one of the two ways, then Continue.
  const [way, setWay] = useState<'' | 'connect' | 'manual'>('');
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
  const [picks, setPicks] = useState<string[][]>([]);
  const [matches, setMatches] = useState<Match[] | null>(null);
  // After a message to the other team: a success popup; the campaign draft stays.
  const [sentTo, setSentTo] = useState('');
  const result = useRef<HTMLParagraphElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const platform: Exclude<Platform, 'manual'> | '' = mode === 'file' ? 'file' : remote;
  const found = platform ? FOUND[platform] : [];
  // Started campaigns are Ongoing: the Stage step still shows, with Ongoing chosen and the rest turned off.
  const skipStage = started(d.start);
  const steps = STEPS;
  const stepAt = steps.findIndex((s) => s.key === screen);

  useEffect(() => {
    headingRef.current?.focus();
    window.scrollTo(0, 0);
  }, [screen, headingRef]);

  const set = (patch: Partial<Draft>) => {
    setD((x) => ({ ...x, ...patch }));
    setErrors((x) => ({ ...x, ...Object.fromEntries(Object.keys(patch).map((k) => [k, ''])), ...Object.fromEntries(Object.keys(patch.alsoType ?? {}).map((k) => [`type-${k}`, ''])) }));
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
    if (screen === 'start') {
      if (!way) return void fail({ way: 'Choose how you want to add your campaign' });
      return choose(way);
    }
    if (screen === 'connect' || screen === 'file') {
      if (screen === 'connect' && !remote) return void fail({ remote: 'Choose the platform' });
      if (find !== 'found') return void fail(screen === 'file' ? { file: 'Choose a CSV or Excel file' } : { find: 'Find your campaigns first' });
      if (!picked.length) return void fail({ picked: 'Choose at least one campaign' });
      return publish();
    }
    if (screen === 'type') {
      if (fail({
        disease: d.disease ? '' : 'Choose the disease',
        type: d.type ? '' : d.also.length ? `Choose the campaign type for ${diseaseOf(d.disease as DiseaseKey).label}` : 'Choose the type of campaign',
        ...Object.fromEntries(d.also.map((k) => [`type-${k}`, d.alsoType[k] ? '' : `Choose the campaign type for ${diseaseOf(k).label}`])),
      })) return;
      return next();
    }
    if (screen === 'when') {
      const e: Record<string, string> = {
        start: d.start ? '' : 'Choose a start date',
        end: !d.end ? 'Choose an end date' : '',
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
      if (fail({ country: d.country ? '' : 'Choose a country', 'lvl-0': d.country && !(picks[0] ?? []).length ? 'Choose at least one Level 1 boundary' : '' })) return;
      set({ areas: deepest(picks).map((k) => ({ path: k.split(SEP), checked: true })) });
      return next();
    }
    if (screen === 'stage') {
      if (!skipStage && fail({ stage: d.stage ? '' : 'Choose the stage your campaign is in' })) return;
      // No review step for manual campaigns: the summary on the right already shows every answer.
      return publish();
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
  // A co-delivered campaign is named after every campaign type in it.
  const autoName = () => [d.type, ...d.also.map((k) => d.alsoType[k])].map((x) => typeOf(x)?.label).filter(Boolean).join(' + ') || 'Campaign';
  const allDz = () => [d.disease, ...d.also].filter(Boolean) as DiseaseKey[];
  const mineList = (): Mine[] =>
    mode === 'manual'
      ? [{ label: autoName(), country: d.country, disease: (d.disease || typeOf(d.type)!.disease) as DiseaseKey, diseases: allDz(), start: d.start, end: d.end, areas: [...new Set(d.areas.flatMap((a) => a.path))], rank: (skipStage ? 2 : d.stage === 'Planning' ? 0 : 1) as Rank, where: 'calendar' as Where }]
      : found
          .filter((f) => picked.includes(f.id))
          .map((f) => ({ label: f.name, country: f.country, disease: f.disease, diseases: [f.disease], start: f.start, end: f.end, areas: f.places.split(',').map((x) => x.trim()), rank: (started(f.start) ? 2 : 1) as Rank, where: (mode === 'file' ? 'calendar' : remote === 'hcm' ? 'HCM' : 'own') as Where }));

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
          start: f.start, end: f.end, places: f.places, followers: [],
          stage: started(f.start) ? 'Ongoing' : 'All planned',
          source: from,
          areas: f.places.split(',').map((x) => ({ path: [x.trim()], checked: true })),
          emailed: owners.length ? owners : undefined,
          log: [{ at: stamp, what: platform === 'file' ? `Added from ${fileName || 'a file'} (${f.id})` : `Imported from ${from} (${f.id}) and added to the calendar` }],
        }));
    } else {
      added = [
        {
          id: `my-${t}`, platform: 'manual', identifier: '', name: autoName(), country: d.country, disease: (d.disease || typeOf(d.type)!.disease) as DiseaseKey, also: d.also.length ? d.also : undefined,
          start: d.start, end: d.end, places: level1(d.areas).join(', '), followers: [],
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
  const diseaseOpts: Opt[] = DISEASES.map((x) => ({ code: x.key, name: x.label }));
  // Campaign types follow the disease chosen above them.
  const typeOpts: Opt[] = CAMPAIGN_TYPES.filter((x) => x.key === 'co-delivery' || !d.disease || x.disease === d.disease || x.also?.includes(d.disease as DiseaseKey)).map((x) => ({ code: x.key, name: x.label }));
  /* Your campaign so far: shown from the second question on, and on Review. */
  // Every boundary ticked, at every level, added up.
  const areaCount = d.country ? picks.flat().length : 0;
  // Shown once disease and campaign type are both chosen; each point appears when it is answered.
  const showSum = mode === 'manual' && !!ty && !!d.disease && screen !== 'start';
  const dz = ty ? diseaseOf((d.disease || ty.disease) as DiseaseKey) : null;
  const stageNow = skipStage ? 'Ongoing' : d.stage;
  // One point per answer: what, when, where, stage. Points not answered yet stay grey.
  const sumItems: { key: string; icon: ReactNode; label: string; value: string; sub?: string }[] = ty && dz ? [
    { key: 'what', icon: <DiseaseIcon k={dz.key} size={22} />, label: 'Campaign', value: autoName(), sub: `For ${allDz().map((k) => diseaseOf(k).label).join(', ')}` },
    { key: 'when', icon: <Icon name="CalendarToday" size={22} />, label: 'Dates', value: d.start && d.end ? dayRange(d.start, d.end) : '', sub: d.start && d.end ? `${Math.round(toDay(d.end) - toDay(d.start)) + 1} days` : undefined },
    { key: 'where', icon: <Icon name="LocationOn" size={22} />, label: 'Boundaries', value: areaCount ? `${areaCount} ${areaCount === 1 ? 'boundary' : 'boundaries'}` : '', sub: areaCount ? `In ${countryOf(d.country).name}` : undefined },
    { key: 'stage', icon: <Icon name={stageNow === 'Ongoing' ? 'PlayCircle' : stageNow === 'All planned' ? 'CheckCircle' : 'Schedule'} size={22} />, label: 'Stage', value: stageNow, sub: stageNow === 'Ongoing' ? 'The campaign has started' : stageNow === 'All planned' ? 'Dates, teams and supplies are fixed' : stageNow === 'Planning' ? 'Plans are still being made' : undefined },
  ] : [];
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
              </span>
            </span>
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
      <fieldset className="ac-ways" id={`${uid}-way-wrap`} aria-describedby={err('way') ? `${uid}-way-error` : undefined}>
        <legend className="ux-visually-hidden">How would you like to add your campaign?</legend>
        {err('way') && (
          <p className="ac-err" id={`${uid}-way-error`}>
            <Icon name="Error" size={16} />
            {err('way')}
          </p>
        )}
        {(['connect', 'manual'] as const).map((k) => (
          <label key={k} className={`ac-way is-${k}${way === k ? ' is-on' : ''}`}>
            <input type="radio" name={`${uid}-way`} checked={way === k} onChange={() => { setWay(k); setErrors({}); }} />
            <span className="ac-way-check" aria-hidden="true">{way === k && <Icon name="Check" size={16} />}</span>
            <span className="ac-way-art" aria-hidden="true">
              {k === 'connect'
                ? REMOTES.map((r) => <span key={r} className="ac-way-logo"><PlatformMark k={r} size={32} /></span>)
                : <span className="ac-way-ic"><Icon name="Edit" size={26} /></span>}
            </span>
            <span className="ac-way-text">
              <strong>{MODE_LABEL[k]}</strong>
              <span>{k === 'connect' ? 'DHIS2, CommCare or Reveal. Sign in and choose your campaigns.' : 'Answer a few questions about your campaign: its type, dates, boundaries and stage.'}</span>
            </span>
          </label>
        ))}
      </fieldset>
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
            <p className="ac-box-lead">Enter the details of your {platformOf(remote).name} account.</p>
            <AlertCard label="What We Read" className="ac-read" additionalElements={[<p key="r">We only read your campaign names, dates and boundaries.</p>]} />
            <div className="ac-grid ac-signin">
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
      <>
        <DField id={`${uid}-disease`} label="Disease" desc="Delivering for more than one disease together? Choose each one." error={err('disease')}>
          <div className={`ac-ms ac-dz-ms${allDz().length === 1 ? ' is-one' : ''}${allDz().length === 0 ? ' is-empty' : ''}`} data-one={allDz().length === 1 ? diseaseOf(allDz()[0]).label : undefined}>
            <MultiSelectDropdown key={allDz().join('|') || 'none'} options={diseaseOpts} optionsKey="name" chipsKey="code" isSearchable disablePortal
              selected={diseaseOpts.filter((o) => allDz().includes(o.code as DiseaseKey))} defaultLabel="Choose a disease"
              config={{ isDropdownWithChip: true, numberOfChips: 6, clearLabel: 'Clear All' }}
              onSelect={(sel: [unknown, Opt][]) => {
                const codes = (sel ?? []).map((x) => x[1].code as DiseaseKey);
                if (codes.join('|') === allDz().join('|')) return;
                const typeFor = (k: DiseaseKey) => (k === d.disease ? d.type : d.alsoType[k] ?? '');
                const [first, ...rest] = codes;
                set({ disease: first ?? '', type: first ? typeFor(first) : '', also: rest, alsoType: Object.fromEntries(rest.map((k) => [k, typeFor(k)])) });
              }}
              t={(x: string) => (x === 'NO_RESULTS_FOUND' ? 'No results found' : diseaseOpts.find((o) => o.code === x)?.name ?? x)} />
          </div>
        </DField>
        {allDz().length < 2 ? (
          <DField id={`${uid}-type`} label="Campaign type" error={err('type')}>
            <Dropdown key={d.disease || 'none'} option={typeOpts} optionKey="name" selected={typeOpts.find((o) => o.code === d.type)} isSearchable disabled={!d.disease}
              select={(o: Opt) => set({ type: o.code })} placeholder={d.disease ? 'Choose a campaign type' : 'Choose the disease first'} ariaLabel="Campaign type" t={T} />
          </DField>
        ) : (
          <section className="ac-box ac-co" aria-labelledby={`${uid}-coh`}>
            <h2 id={`${uid}-coh`}>What is delivered for each disease?</h2>
            <p className="ac-box-lead">Choose the campaign type for each disease in this co-delivered campaign.</p>
            {allDz().map((k) => {
              const opts: Opt[] = CAMPAIGN_TYPES.filter((x) => x.key !== 'co-delivery' && (x.disease === k || x.also?.includes(k))).map((x) => ({ code: x.key, name: x.label }));
              const key = k === d.disease ? 'type' : `type-${k}`;
              const cur = k === d.disease ? d.type : d.alsoType[k];
              return (
                <DField key={k} id={`${uid}-${key}`} label={`Campaign type for ${diseaseOf(k).label}`} error={err(key)}>
                  <Dropdown option={opts} optionKey="name" selected={opts.find((o) => o.code === cur)} isSearchable
                    select={(o: Opt) => set(k === d.disease ? { type: o.code } : { alsoType: { ...d.alsoType, [k]: o.code } })}
                    placeholder="Choose a campaign type" ariaLabel={`Campaign type for ${diseaseOf(k).label}`} t={T} />
                </DField>
              );
            })}
          </section>
        )}
      </>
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
                min={k === 'end' && d.start ? d.start : undefined} populators={k === 'end' && d.start ? { min: d.start } : undefined}
                onChange={(e: { target: { value: string } }) => {
                  const v = e.target.value;
                  // The end date cannot come before the start date: days before the start are not offered,
                  // and a later start clears an end date that no longer fits.
                  if (k === 'start') set(d.end && v && d.end < v ? { start: v, end: '' } : { start: v });
                  else if (!(d.start && v && v < d.start)) set({ end: v });
                }} />
            </DField>
          ))}
        </div>
        {!d.showEvents ? (
          <Button variation="link" icon="Add" label="Add Campaign Events" className="ac-link" onClick={() => set({ showEvents: true })} />
        ) : (
          <section className="ac-box ac-events" aria-labelledby={`${uid}-evh`}>
            <div className="ac-ev-top">
              <h2 id={`${uid}-evh`}>Campaign Events <span className="ac-opt">(optional)</span></h2>
              {/* Changed your mind: close the table and drop what was entered in it. */}
              <button type="button" className="ac-ev-x" aria-label="Remove campaign events" title="Remove campaign events"
                onClick={() => {
                  setD((x) => ({ ...x, showEvents: false, events: freshDraft('').events }));
                  setErrors((x) => Object.fromEntries(Object.entries(x).filter(([k]) => !k.startsWith('ev-'))));
                  window.setTimeout(() => (document.querySelector('.ac-form .ac-link') as HTMLElement | null)?.focus(), 0);
                }}><Icon name="Close" size={24} /></button>
            </div>
            <p className="ac-ev-lead">Add what happens inside the campaign, like training or delivery. Each event must fall inside the campaign dates{d.start && d.end ? ` (${dayRange(d.start, d.end)})` : ''}.</p>
            <div className="ac-ev-tbl">
            <div className="ac-ev-head" aria-hidden="true"><span>Event</span><span>Start date</span><span>End date</span><span /></div>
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
                          <TextInput id={`${uid}-${k}-name`} name={`${k}-name`} type="text" value={ev.name} placeholder="Event name" ariaLabel="Event name"
                            onChange={(x: { target: { value: string } }) => setEv(ev.id, { name: x.target.value })} />
                        </div>
                      )}
                      {(['start', 'end'] as const).map((w) => (
                        <div key={w} className="ac-ev-field">
                          <TextInput id={`${uid}-${k}-${w}`} name={`${k}-${w}`} type="date" value={ev[w]}
                            min={(w === 'end' && ev.start) || d.start || undefined} max={d.end || undefined}
                            populators={{ min: (w === 'end' && ev.start) || d.start || undefined, max: d.end || undefined }} ariaLabel={`${w === 'start' ? 'Start date' : 'End date'} of ${n}`}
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
            </div>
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
    lead = 'Choose the country, then the boundaries at each level, as far down as your campaign reaches. You can choose more than one boundary at each level.';
    // Level n lists the areas under everything picked at the level above it.
    const levels: { n: number; options: Opt[] }[] = [];
    if (d.country)
      for (let n = 0; n < 4; n++) {
        const parents = n === 0 ? [''] : picks[n - 1] ?? [];
        const options = parents.flatMap((pk) => kidsOf(d.country, pk ? pk.split(SEP) : []).map((a) => ({ code: pk ? pk + SEP + a.name : a.name, name: a.name })));
        if (!options.length) break;
        levels.push({ n, options });
      }
    const setLevel = (n: number, codes: string[]) => {
      // Dropping an area also drops what was picked under it.
      const next = [...picks.slice(0, n), codes];
      for (let m = n + 1; m < picks.length; m++) next.push((picks[m] ?? []).filter((k) => next[m - 1].some((p) => k.startsWith(p + SEP))));
      setPicks(next);
      setErrors({});
    };
    const msT = (x: string) => (x === 'NO_RESULTS_FOUND' ? 'No results found' : x.split(SEP).pop() ?? x);
    body = (
      <>
        <DField id={`${uid}-country`} label="Country" error={err('country')}>
          <Dropdown option={countryOpts} optionKey="name" selected={countryOpts.find((o) => o.code === d.country)} isSearchable
            select={(o: Opt) => { set({ country: o.code, areas: [] }); setPicks([]); }} placeholder="Choose a country" ariaLabel="Country" t={T} />
        </DField>
        {d.country && (
          <section className="ac-box" aria-labelledby={`${uid}-ah`}>
            <h2 id={`${uid}-ah`}>Boundaries in {countryOf(d.country).name}</h2>
            <div className="ac-levels">
              {levels.map(({ n, options }) => (
                <DField key={n} id={`${uid}-lvl-${n}`} label={`Level ${n + 1}`} optional={n > 0} error={n === 0 ? err('lvl-0') : undefined}>
                  <div className="ac-ms">
                    <MultiSelectDropdown key={`${n}-${(picks[n - 1] ?? []).join('|')}`} options={options} optionsKey="name" chipsKey="code" isSearchable disablePortal
                      selected={options.filter((o) => (picks[n] ?? []).includes(o.code))} defaultLabel={`Choose Level ${n + 1}`}
                      config={{ isDropdownWithChip: true, numberOfChips: 6, clearLabel: 'Clear All' }}
                      onSelect={(sel: [unknown, Opt][]) => {
                        const codes = (sel ?? []).map((x) => x[1].code);
                        if (codes.join('|') !== (picks[n] ?? []).join('|')) setLevel(n, codes);
                      }}
                      t={msT} />
                  </div>
                </DField>
              ))}
            </div>
          </section>
        )}
      </>
    );
  } else if (screen === 'stage') {
    title = 'What stage is your campaign in?';
    lead = skipStage ? 'Your campaign has started, so its stage is Ongoing.' : 'Choose how far along your plans are. People use this to see how firm your dates are.';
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
          ['Planning', 'Plans are still being made. Dates may change.', 'Schedule'],
          ['All planned', 'Dates, teams and supplies are fixed.', 'CheckCircle'],
          ['Ongoing', 'The campaign has started.', 'PlayCircle'],
        ] as const).map(([k, desc, icon]) => {
          // Ongoing only once the start date has passed; then it is the only choice.
          const on = skipStage ? k === 'Ongoing' : d.stage === k;
          const off = skipStage ? k !== 'Ongoing' : k === 'Ongoing';
          return (
          <label key={k} className={`ac-stage${on ? ' is-on' : ''}${off ? ' is-off' : ''}`}>
            <input type="radio" name={`${uid}-stage`} checked={on} disabled={off} onChange={() => { if (k !== 'Ongoing') set({ stage: k }); }} />
            <span className="ac-stage-ic" aria-hidden="true"><Icon name={icon} size={24} /></span>
            <span className="ac-stage-text">
              <strong>{k}</strong>
              <span>{desc}</span>
            </span>
            <span className="ac-stage-dot" aria-hidden="true" />
          </label>
          );
        })}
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
            <Row k="Disease" v={allDz().map((k) => diseaseOf(k).label).join(', ')} />
            <Row k="Campaign type" v={autoName()} />
          </RevSec>
          <RevSec id={`${uid}-r2`} title="When" action={edit('when', 'dates')}>
            <Row k="Dates" v={d.start && d.end ? dayRange(d.start, d.end) : ''} />
            {evs.length > 0 && <Row k="Events" v={<ul className="ac-plain">{evs.map((e) => <li key={e.id}>{e.name}: {dayRange(e.start, e.end)}</li>)}</ul>} />}
          </RevSec>
          <RevSec id={`${uid}-r3`} title="Where" action={edit('where', 'boundaries')}>
            <Row k="Country" v={d.country ? countryOf(d.country).name : ''} />
            <Row k="Boundaries" v={d.areas.map((a) => a.path.join(' › ')).join(', ')} />
          </RevSec>
          <RevSec id={`${uid}-r4`} title="Stage" action={edit('stage', 'stage')}>
            <Row k="Stage" v={skipStage ? 'Ongoing (the start date has passed)' : d.stage} />
          </RevSec>
        </>
      );
  }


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
        <div className="ac-sticky">
          <nav className="ac-crumbs" aria-label="Breadcrumb">
            <ol>
              <li><a href="#/home">Home</a></li>
              <li><a href="#/my">My Campaigns</a></li>
              <li><span aria-current="page">Add Campaign</span></li>
            </ol>
          </nav>
        </div>
        <div className={`ac-layout${showSum ? ' has-side' : ''}`}>
          <section className="cg ac-card" aria-labelledby={`${uid}-h`}>
            {mode === 'manual' && stepAt >= 0 && (
            <div className="ac-stepper-wrap" style={{ '--n': steps.length } as CSSProperties}>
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
            </div>
          )}
            <h1 id={`${uid}-h`} ref={headingRef} tabIndex={-1}>{title}</h1>
            {lead && <p className="ac-lead">{lead}</p>}
            <form noValidate className="ac-form" onSubmit={(e) => e.preventDefault()}>
              {body}
            </form>
          </section>
          {showSum && (
            <aside className="ac-side ac-sum" aria-labelledby={`${uid}-sum`}>
              <h2 id={`${uid}-sum`}>Your Campaign Summary</h2>
              <ul className="ac-sum-list">
                {sumItems.filter((it) => it.value).map((it) => (
                  <li key={it.key} className={it.value ? 'is-done' : 'is-todo'}>
                    <span className="ac-sum-ic" aria-hidden="true">{it.icon}</span>
                    <span className="ac-sum-text">
                      <span className="ac-sum-k">{it.label}</span>
                      <strong>{it.value || 'Not added yet'}</strong>
                      {it.value && it.sub && <span className="ac-sum-sub">{it.sub}</span>}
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
            {screen === 'review' ? (
              <Button variation="primary" label="Publish" onClick={() => publish()} />
            ) : (
              <Button variation="primary" label={(mode === 'manual' && screen === 'stage') || ((screen === 'connect' || screen === 'file') && find === 'found') ? 'Publish' : fromReview ? 'Back to Review' : 'Continue'} onClick={onContinue} />
            )}
          </div>
        </footer>
      </main>

      {matches && <MatchAlert matches={matches} onEdit={() => setMatches(null)} onPublish={() => publish(true)}
        onSent={(to) => { setMatches(null); setSentTo(to); }} />}
      {sentTo && createPortal(
        <PopUp className="ma-pop ma-ok" onClose={() => setSentTo('')} onOverlayClick={() => setSentTo('')}
          footerChildren={[<Button key="add" variation="primary" label="Add My Campaign" onClick={() => { setSentTo(''); publish(true); }} />]}>
          <div className="ma-ok-body" role="status">
            <span className="ma-ok-ic" aria-hidden="true"><Icon name="CheckCircle" size={80} /></span>
            <h2>Message Sent Successfully</h2>
            <p>We sent your message to {sentTo} by email. In the meantime, you can add your campaign to the calendar.</p>
          </div>
        </PopUp>,
        document.body,
      )}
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

/** The suggestion copy shown on the flag (the user's own wording). Named as "your campaign" and "their campaign", like the table. */
function suggestions(m: Match): string[] {
  const day = (iso: string) => fmtRange(toDay(iso), toDay(iso));
  const o = m.other;
  const bStart = o.rounds[0].start;
  const b: { rank: Rank; where: Where } = {
    rank: toDay(bStart) <= todayDay() ? 2 : o.stage === 'Planned' ? 0 : 1,
    where: o.source === 'HCM Console' ? 'HCM' : o.source === 'Non-digital' ? 'calendar' : 'own',
  };
  const a = m.mine;
  const aType = a.label;
  const bType = kindOf(o);
  // Where each side makes the change. "Own platform" is said as yours or theirs, never "its own".
  const inWhere = (w: Where, who: 'A' | 'B') => (w === 'HCM' ? 'HCM' : w === 'calendar' ? 'the calendar' : who === 'A' ? 'your own platform' : 'their own platform');
  const out = [
    m.shared.length
      ? `These two campaigns are in the same boundaries on the same days (${m.range}).`
      : `These two campaigns are in ${countryOf(o.country)?.name ?? o.country} on the same days (${m.range}), in different boundaries.`,
    ...(() => {
      const sameKind = aType.toLowerCase() === bType.toLowerCase();
      // Co-delivered: name the disease the two campaigns share, and the rest.
      const theirs = [o.disease, ...(o.also ?? [])];
      const both = a.diseases.filter((k) => theirs.includes(k));
      const dz = (both.length ? both : a.diseases).map((k) => diseaseOf(k).label).join(', ');
      const mineDz = a.diseases.map((k) => diseaseOf(k).label).join(', ');
      const theirDz = theirs.map((k) => diseaseOf(k).label).join(', ');
      // Same disease but a different campaign type: one point, not two.
      if (m.sameType && !sameKind) return [`You are running a campaign for the same disease type (${dz}), but the campaign types differ (${aType} and ${bType}).`];
      return [
        m.sameType ? `You are running a campaign for the same disease type (${dz}).` : `The disease types differ (${mineDz} and ${theirDz}).`,
        sameKind ? `Both campaigns are the same campaign type (${aType}).` : `The campaign types differ (${aType} and ${bType}).`,
      ];
    })(),
    m.shared.length
      ? 'You may like to ask the other team how you can work together. You could share visits on those days, or run one after the other.'
      : 'You may like to ask the other team how you can work together on those days.',
  ];
  const change = (name: string, rank: Rank, start: string, w: Where, who: 'A' | 'B') => rank === 0
    ? `${name} is still being planned and starts on ${day(start)}, so it can change more easily. If you both agree, you may like to update its dates or boundaries so the two fit together. ${who === 'A' ? 'You' : 'They'} can do this in ${inWhere(w, who)}.`
    : `${name} is confirmed and starts on ${day(start)}. It has more room to change than the other campaign. If you both agree, you may like to update its dates or boundaries so the two fit together. ${who === 'A' ? 'You' : 'They'} can do this in ${inWhere(w, who)}.`;
  if (a.rank === 0 && b.rank === 0) {
    const how = a.where === 'own' && b.where === 'own' ? 'You can do this in your own platform, and they can in their own platform.'
      : a.where !== b.where ? `You can change your campaign in ${inWhere(a.where, 'A')}, and they can change theirs in ${inWhere(b.where, 'B')}.`
      : `You can do this in ${inWhere(a.where, 'A')}.`;
    out.push(`Both campaigns are still being planned (they start on ${day(a.start)} and ${day(bStart)}), so either team can change. You may like to agree on dates and boundaries together. ${how}`);
  } else if (a.rank < b.rank) {
    out.push(change('Your campaign', a.rank, a.start, a.where, 'A'));
    if (b.rank === 2) out.push(`Their campaign is ongoing and started on ${day(bStart)}, so its dates stay the same.`);
  } else if (b.rank < a.rank) {
    out.push(change('Their campaign', b.rank, bStart, b.where, 'B'));
    if (a.rank === 2) out.push(`Your campaign is ongoing and started on ${day(a.start)}, so its dates stay the same.`);
  }
  if (a.where === 'HCM' && b.where === 'HCM') out.push('Both campaigns are in HCM. HCM Console may have a template to set them up as one.');
  return out;
}

/** What the owner of the other campaign gets by email, in the words of the Hackathon Cases sheet. */
function messageToThem(m: Match): string[] {
  const o = m.other;
  const theirDays = o.rounds.reduce((n, r) => n + toDay(r.end) - toDay(r.start) + 1, 0);
  const pct = (a: number, b: number) => `${Math.round((100 * a) / Math.max(1, b))}%`;
  const strength = m.score >= 80 ? 'Strong match' : m.score >= 60 ? 'Good match' : 'Match';
  return [
    `${strength} (${m.score}%)`,
    `${pct(Math.min(m.common, theirDays), theirDays)} of your campaign's days overlap`,
    `${pct(m.shared.length, o.districts.length)} of your boundaries are shared`,
    m.mine.label.toLowerCase() === kindOf(o).toLowerCase() ? 'Your campaign type matches theirs' : 'Your campaign type is different from theirs',
  ];
}

/** The overlap popup: one side-by-side table (like the duplication review), facts only, a Match or Different tag per row. */
function MatchAlert({ matches, onEdit, onPublish, onSent }: { matches: Match[]; onEdit: () => void; onPublish: () => void; onSent: (to: string) => void }) {
  const [at, setAt] = useState(0);
  // compare: the side-by-side table (alert). view: the other campaign's details. message: write to its owner.
  const [pane, setPane] = useState<'compare' | 'view' | 'message'>('compare');
  const [extra, setExtra] = useState('');
  const [sentTo, setSentTo] = useState<string[]>([]);
  const [shareCamp, setShareCamp] = useState(false);
  const [shareContact, setShareContact] = useState(false);
  const m = matches[at];
  const p = partnerOf(m.other.partner);
  const twice = matches[0].score >= 95;
  const shared = m.shared.length > 0;
  const heading = twice ? 'Campaign May Already Be on the Calendar'
    : matches.length > 1 ? `${matches.length} Campaigns Run at the Same Time` : 'Campaign Runs at the Same Time';
  const where = countryOf(m.mine.country).name;
  const message = twice
    ? `A campaign in ${where} has the same disease, dates and boundaries as yours. Review the details below.`
    : shared
    ? `A campaign in ${where} runs in the same boundaries on the same days. Review the details below.`
    : `A campaign in ${where} runs on the same days. Review the details below.`;
  const count = (n: number) => `${n} ${n === 1 ? 'boundary' : 'boundaries'}`;
  type Row = { label: string; mine: string; theirs: string; res: 'same' | 'diff' | 'part' };
  const rows: Row[] = [
    { label: 'Campaign', mine: m.mine.label, theirs: kindOf(m.other), res: m.mine.label.toLowerCase() === kindOf(m.other).toLowerCase() ? 'same' : 'diff' },
    { label: 'Disease', mine: m.mine.diseases.map((k) => diseaseOf(k).label).join(', '), theirs: diseaseOf(m.other.disease).label, res: m.sameType ? 'same' : 'diff' },
    { label: 'Dates', mine: m.mineRange, theirs: m.theirRange, res: m.mineRange === m.theirRange ? 'same' : 'part' },
    { label: 'Boundaries', mine: count(m.mine.areas.length), theirs: count(m.other.districts.length), res: !shared ? 'diff' : m.shared.length === m.other.districts.length && m.shared.length >= m.mine.areas.length ? 'same' : 'part' },
  ];
  // The Result column: Match, part the same, or Different, as a tag.
  const tag = (r: Row) => r.res === 'same' ? <Tag label="Match" type="error" showIcon={false} stroke />
    : r.res === 'part' ? <Tag label={r.label === 'Dates' ? `${m.common} ${m.common === 1 ? 'day' : 'days'} in common` : `${count(m.shared.length)} in common`} type="warning" showIcon={false} stroke />
    : <Tag label="Different" type="success" showIcon={false} stroke />;
  const todo = twice
    ? [`Check with ${p.name} whether this is the same campaign.`, 'If it is the same campaign, go back and do not add this one.']
    : suggestions(m);
  // Their campaign and the message are their own popup: the alert closes, your campaign draft stays as it is.
  if (pane !== 'compare') {
    const sent = sentTo.includes(m.other.id);
    return createPortal(
      <PopUp className="ma-pop ma-side" heading={pane === 'message' ? `Message to ${p.name}` : 'Their Campaign'} onClose={onEdit} onOverlayClick={onEdit}
        description={pane === 'message'
          ? `We send this message to ${p.name} by email. Add your request or idea, and choose what you share with them. Their email stays private.`
          : `What ${p.name} has added to the calendar for this campaign.`}
        footerChildren={pane === 'message' ? [
          <Button key="cancel" variation="secondary" label="Cancel" onClick={() => setPane('view')} />,
          <Button key="send" variation="primary" label="Send Message" isDisabled={!(shareCamp && shareContact)} onClick={() => { setSentTo([...new Set([...sentTo, m.other.id])]); onSent(p.name); }} />,
        ] : [
          <Button key="pub" variation="secondary" label="Skip and Add My Campaign" onClick={onPublish} />,
          sent ? null : <Button key="msg" variation="primary" icon="Email" label="Send a Message" onClick={() => setPane('message')} />,
        ].filter(Boolean)}>
        {pane === 'view' && (
          <div className="ma-them">
            <div className="ma-them-head">
              <img className="ma-logo" src={p.logo} alt="" />
              <span><strong>{kindOf(m.other)}</strong><span>{p.name}</span></span>
            </div>
            <dl className="ma-dl">
              <div><dt>Disease</dt><dd>{diseaseOf(m.other.disease).label}</dd></div>
              <div><dt>What is delivered</dt><dd>{m.other.intervention || '–'}</dd></div>
              <div><dt>Dates</dt><dd>{m.other.rounds.map((r, k) => <span key={k}>{m.other.rounds.length > 1 ? `Round ${k + 1}: ` : ''}{fmtRange(toDay(r.start), toDay(r.end))}</span>)}</dd></div>
              <div><dt>Boundaries</dt><dd>{m.other.districts.join(', ')}, {countryOf(m.other.country).name}</dd></div>
              <div><dt>Stage</dt><dd>{m.other.stage}</dd></div>
            </dl>
          </div>
        )}
        {pane === 'message' && (
          <div className="ma-msg">
            <div className={`ma-msg-box ${m.score >= 80 ? 'is-strong' : 'is-good'}`} aria-label="What they will get">
              <strong>{messageToThem(m)[0]}</strong>
              <ul>{messageToThem(m).slice(1).map((t) => <li key={t}>{t}</li>)}</ul>
            </div>
            <label htmlFor="ma-note" className="ma-msg-label">Your request or idea <span className="ac-opt">(optional)</span></label>
            <textarea id="ma-note" className="ma-note-in" rows={3} value={extra} onChange={(e) => setExtra(e.target.value)} />
            {/* Nothing is shared unless the person ticks it. */}
            <fieldset className="ma-consent">
              <legend className="ux-visually-hidden">What you share with {p.name}</legend>
              <label className="ma-ck">
                <input type="checkbox" checked={shareCamp} onChange={(e) => setShareCamp(e.target.checked)} />
                <span>I agree to share my campaign details (name, disease, dates and boundaries) with {p.name}.</span>
              </label>
              <label className="ma-ck">
                <input type="checkbox" checked={shareContact} onChange={(e) => setShareContact(e.target.checked)} />
                <span>I agree to share my name and email with {p.name}, so they can reply to me directly.</span>
              </label>
            </fieldset>
          </div>
        )}
      </PopUp>,
      document.body,
    );
  }

  return createPortal(
    <PopUp className="ma-pop" type="alert" alertHeading={heading} alertMessage={message} onClose={onEdit} onOverlayClick={onEdit}
      showAlertAsSvg iconFill="#B91900"
      footerChildren={[
        <Button key="pub" variation="secondary" label="Skip and Add My Campaign" onClick={onPublish} />,
        <Button key="view" variation="primary" label="View Their Campaign" onClick={() => setPane('view')} />,
      ]}>
      {/* The cross closes the popup and goes back to edit the campaign. */}
      <button type="button" className="ma-x" aria-label="Close and go back to edit" title="Close" onClick={onEdit}><Icon name="Close" size={24} /></button>
      {matches.length > 1 && (
        <div className="ma-pick" role="group" aria-label="Campaigns at the same time">
          {matches.map((x, k) => (
            <button key={x.other.id} type="button" className={k === at ? 'is-on' : ''} aria-pressed={k === at} onClick={() => { setAt(k); setExtra(''); }}>
              {kindOf(x.other)}<span>{partnerOf(x.other.partner).name}</span>
            </button>
          ))}
        </div>
      )}
      {shared && (
        <p className="ma-bar">{m.score}% Match Found</p>
      )}
      <table className="ma-cmp">
        <caption className="ma-sr">Your campaign compared with {kindOf(m.other)} by {p.name}</caption>
        <thead><tr><th scope="col">Detail</th><th scope="col">Your campaign</th><th scope="col">This campaign</th><th scope="col">Result</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label} className={`ma-r-${r.res}`}>
              <th scope="row">{r.label}</th><td>{r.mine}</td><td>{r.theirs}</td><td>{tag(r)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {todo.length > 0 && (
        <AlertCard label="What You Can Do" className="ma-todo"
          additionalElements={[<ul key="t">{todo.map((t) => <li key={t}>{t}</li>)}</ul>]} />
      )}
    </PopUp>,
    document.body,
  );
}
