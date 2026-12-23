/**
 * What a signed-in organisation has added to DIGIT Campaign Calendar.
 * A prototype: kept in this browser only (localStorage), nothing is sent anywhere.
 */
import type { DiseaseKey } from '../view/data';

export type Platform = 'hcm' | 'dhis2' | 'commcare' | 'reveal' | 'file' | 'manual';

export const PLATFORMS: {
  key: Platform;
  name: string;
  by: string;
  mark: string;
  colour: string;
  tint: string;
  /** The one thing that finds the campaign in that system. */
  id?: { label: string; hint: string; example: string };
}[] = [
  {
    key: 'hcm', name: 'HCM Console', by: 'DIGIT Health Campaign Management', mark: 'H', colour: '#A33E0B', tint: '#FBEEE8',
    id: { label: 'Campaign number', hint: 'Find it on the campaign page in HCM Console.', example: 'CMP-2026-01-15-000123' },
  },
  {
    key: 'dhis2', name: 'DHIS2', by: 'University of Oslo', mark: 'D2', colour: '#234F72', tint: '#E6EEF5',
    id: { label: 'Program ID', hint: 'The 11-character ID of the program in DHIS2.', example: 'IpHINAT79UW' },
  },
  {
    key: 'commcare', name: 'CommCare', by: 'Dimagi', mark: 'CC', colour: '#175C39', tint: '#E4F2EA',
    id: { label: 'Project space', hint: 'The name in your CommCare address: commcarehq.org/a/project-space', example: 'polio-ng-2026' },
  },
  {
    key: 'reveal', name: 'Reveal', by: 'Akros', mark: 'R', colour: '#563889', tint: '#EFE9F7',
    id: { label: 'Plan ID', hint: 'Find it on the plan page in Reveal.', example: 'PLAN-0042' },
  },
  { key: 'file', name: 'CSV or Excel file', by: 'A file you uploaded', mark: 'XL', colour: '#175C39', tint: '#E4F2EA' },
  { key: 'manual', name: 'Added manually', by: 'No system to connect', mark: '+', colour: '#505A5F', tint: '#EEF0F1' },
];
export const platformOf = (k: Platform) => PLATFORMS.find((p) => p.key === k)!;

export type LogEntry = { at: string; what: string };
export type Follower = { name: string; kind: string; since: string };

export type MyCampaign = {
  id: string;
  platform: Platform;
  identifier: string;
  name: string;
  country: string;
  disease: DiseaseKey;
  /** Co-delivered campaign: the other diseases it covers, after the first. */
  also?: DiseaseKey[];
  start: string;
  end: string;
  places: string;
  followers: Follower[];
  log: LogEntry[];
  /** From the "Add campaign" steps; older entries may not have these. */
  type?: string;
  events?: { name: string; start: string; end: string }[];
  areas?: { path: string[]; checked: boolean }[];
  stage?: 'Planning' | 'All planned' | 'Confirmed' | 'Ongoing';
  contact?: string;
  email?: string;
  link?: string;
  tags?: string[];
  source?: string;
  /** Owners of matching campaigns who were sent one email about the overlap. */
  emailed?: string[];
};

/** Campaign types for "Add campaign", and the calendar colour group each one belongs to. */
export const CAMPAIGN_TYPES: { key: string; label: string; disease: DiseaseKey; /** Other diseases this type is also offered for */ also?: DiseaseKey[] }[] = [
  { key: 'mda', label: 'Mass drug administration', disease: 'ntd' },
  { key: 'immunisation', label: 'Immunisation campaign', disease: 'measles', also: ['polio'] },
  { key: 'smc', label: 'SMC (seasonal malaria chemoprevention)', disease: 'malaria' },
  { key: 'bednet', label: 'Bed net distribution', disease: 'malaria' },
  { key: 'irs', label: 'IRS (indoor residual spraying)', disease: 'malaria' },
  { key: 'ntd-oncho', label: 'NTD – Onchocerciasis (river blindness)', disease: 'ntd' },
  { key: 'ntd-lf', label: 'NTD – Lymphatic filariasis', disease: 'ntd' },
  { key: 'ntd-trachoma', label: 'NTD – Trachoma', disease: 'ntd' },
  { key: 'measles-rubella', label: 'Measles-rubella', disease: 'measles' },
  { key: 'polio', label: 'Polio', disease: 'polio' },
  { key: 'vita', label: 'Vitamin A supplementation', disease: 'vita' },
  { key: 'co-delivery', label: 'Co-delivery (more than one campaign together)', disease: 'malaria' },
];
export const typeOf = (k: string) => CAMPAIGN_TYPES.find((t) => t.key === k);

export type Profile = { name: string; org: string; orgType: string; logo: string; country?: string; countries?: string[]; email?: string; language?: string; uses?: string[] };
/** A campaign taken off the calendar, kept only for the change log. */
export type Removed = { id: string; name: string; country: string; at: string; why: string; log: LogEntry[] };
export type MyData = { profile: Profile; campaigns: MyCampaign[]; removed?: Removed[] };

const KEY = 'hcc-my-v1';
const EMPTY: MyData = { profile: { name: '', org: '', orgType: '', logo: '' }, campaigns: [] };

export function loadMy(): MyData {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...EMPTY, ...JSON.parse(raw) } : EMPTY;
  } catch {
    return EMPTY;
  }
}

export function saveMy(d: MyData) {
  try {
    localStorage.setItem(KEY, JSON.stringify(d));
  } catch {
    // Storage can be full or blocked (a large logo); the page still works for this visit.
  }
}

export const nowStamp = () => new Date().toISOString();

/** Sample followers for a new campaign, so the page shows what following looks like. */
export const SAMPLE_FOLLOWERS: Follower[] = [
  { name: 'Clinton Health Access Initiative', kind: 'NGO', since: '2026-12-23' },
  { name: 'Population Services International', kind: 'NGO', since: '2026-12-23' },
  { name: 'Malaria Consortium', kind: 'NGO', since: '2026-12-23' },
];
