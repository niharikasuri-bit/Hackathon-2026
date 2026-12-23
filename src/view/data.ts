/**
 * Sample data for the view-only calendar. Organisation names come from the
 * DIGIT HCM partners page;
 * every campaign, date and number here is made up for the prototype.
 */

export type DiseaseKey = 'polio' | 'measles' | 'malaria' | 'ntd' | 'vita';
export type Source = 'HCM Console' | 'DHIS2' | 'CommCare' | 'Reveal' | 'Non-digital';
export const SOURCES: Source[] = ['HCM Console', 'DHIS2', 'CommCare', 'Reveal', 'Non-digital'];
export type Stage = 'Planned' | 'Confirmed';
export type Status = 'Planned' | 'Confirmed' | 'Ongoing' | 'Completed';

export const DISEASES: { key: DiseaseKey; label: string; short: string; colour: string; tint: string }[] = [
  { key: 'polio', label: 'Polio', short: 'Polio', colour: '#1D6FB8', tint: '#E6F0FA' },
  { key: 'measles', label: 'Measles and rubella', short: 'Measles', colour: '#B4237A', tint: '#FBE9F3' },
  { key: 'malaria', label: 'Malaria', short: 'Malaria', colour: '#0F7B5F', tint: '#E3F4EE' },
  { key: 'ntd', label: 'Neglected tropical diseases', short: 'NTDs', colour: '#6B46A8', tint: '#F0EBF8' },
  { key: 'vita', label: 'Vitamin A deficiency', short: 'Vitamin A deficiency', colour: '#9A5200', tint: '#FCF0E1' },
];
// Campaigns saved earlier may carry a type that is no longer a disease: show them under 'Other'.
export const diseaseOf = (k: DiseaseKey) => DISEASES.find((d) => d.key === k) ?? { key: k, label: 'Other', short: 'Other', colour: '#505A5F', tint: '#F3F3F3' };

export type Partner = { id: string; name: string; short: string; colour: string; logo: string };
const logo = (f: string) => `${import.meta.env.BASE_URL}partners/logo-${f}.png`;
export const PARTNERS: Partner[] = [
  { id: 'chai', name: 'Clinton Health Access Initiative', short: 'CHAI', colour: '#8A3B12', logo: logo('chai') },
  { id: 'mc', name: 'Malaria Consortium', short: 'Malaria Consortium', colour: '#0F7B5F', logo: logo('malaria-consortium') },
  { id: 'crs', name: 'Catholic Relief Services', short: 'CRS', colour: '#0B4B66', logo: logo('crs') },
  { id: 'psi', name: 'Population Services International', short: 'PSI', colour: '#1F6FA8', logo: logo('psi') },
  { id: 'undp', name: 'UNDP', short: 'UNDP', colour: '#5A4A9C', logo: logo('undp') },
  { id: 'gbm', name: 'Goodbye Malaria', short: 'Goodbye Malaria', colour: '#A3245F', logo: logo('goodbye-malaria') },
];
export const partnerOf = (id: string) => PARTNERS.find((p) => p.id === id)!;

export const COUNTRIES: { code: string; name: string; lat: number; lng: number }[] = [
  { code: 'NGA', name: 'Nigeria', lat: 9.6, lng: 8.1 },
  { code: 'TCD', name: 'Chad', lat: 13.5, lng: 18.7 },
  { code: 'NER', name: 'Niger', lat: 15.6, lng: 9.4 },
  { code: 'CMR', name: 'Cameroon', lat: 7.0, lng: 12.4 },
  { code: 'KEN', name: 'Kenya', lat: 0.4, lng: 37.9 },
  { code: 'UGA', name: 'Uganda', lat: 1.4, lng: 32.4 },
  { code: 'ETH', name: 'Ethiopia', lat: 8.6, lng: 39.6 },
  { code: 'COD', name: 'DR Congo', lat: -2.9, lng: 23.6 },
  { code: 'TZA', name: 'Tanzania', lat: -6.3, lng: 34.8 },
  { code: 'MOZ', name: 'Mozambique', lat: -17.3, lng: 35.5 },
  { code: 'BFA', name: 'Burkina Faso', lat: 12.3, lng: -1.6 },
  { code: 'MLI', name: 'Mali', lat: 17.4, lng: -3.5 },
  { code: 'PAK', name: 'Pakistan', lat: 30.4, lng: 69.3 },
  { code: 'AFG', name: 'Afghanistan', lat: 33.9, lng: 67.7 },
  { code: 'IND', name: 'India', lat: 22.5, lng: 79.0 },
  { code: 'BGD', name: 'Bangladesh', lat: 23.7, lng: 90.3 },
];
export const countryOf = (code: string) => COUNTRIES.find((c) => c.code === code)!;

export type Round = { start: string; end: string };
export type Campaign = {
  id: string;
  code: string;
  name: string;
  country: string;
  disease: DiseaseKey;
  /** Co-delivered campaign: the other diseases it covers, after the first. */
  also?: DiseaseKey[];
  intervention: string;
  partner: string;
  source: Source;
  stage: Stage;
  districts: string[];
  rounds: Round[];
  integrated?: string; // id of the campaign it is delivered together with
  updated: string;
  /** Non-digital campaigns: what the team told us happens inside the campaign, asked when it is added. */
  reported?: Activity[];
};
export type Activity = { start: string; end: string; what: string };

type Row = [string, string, DiseaseKey, string, string, Source, Stage, string[], [string, string][], string?, string?];

// [code, country, disease, intervention, partner, source, stage, districts, rounds, integrated-with, last update]
// Sample answers for non-digital campaigns: asked from the team when the campaign is added.
const REPORTED: Record<string, Activity[]> = {
  'TCD-2026 Measles outbreak response': [
    { start: '2026-12-14', end: '2026-12-18', what: 'Vaccination at health centres' },
    { start: '2026-12-19', end: '2026-12-25', what: 'House-to-house vaccination' },
    { start: '2026-12-26', end: '2026-12-28', what: 'Catch-up in villages that were missed' },
  ],
  'CMR-2027 Far North vitamin A': [
    { start: '2027-02-09', end: '2027-02-11', what: 'Vitamin A at health centres and schools' },
    { start: '2027-02-12', end: '2027-02-13', what: 'Outreach to villages far from a health centre' },
  ],
  'ETH-2026 Measles outbreak response': [
    { start: '2026-12-01', end: '2026-12-10', what: 'Vaccination at health centres' },
    { start: '2026-12-11', end: '2026-12-22', what: 'Mobile teams in camps and settlements' },
    { start: '2026-12-23', end: '2026-12-26', what: 'Catch-up for children who were missed' },
  ],
};

const ROWS: Row[] = [
  ['NGA-2027 MDA for schistosomiasis', 'NGA', 'ntd', 'Praziquantel', 'undp', 'DHIS2', 'Planned', ['Kebbi', 'Niger'], [['2027-02-08', '2027-02-14']]],
  ['KEN-2027 Immunisation week', 'KEN', 'measles', 'Routine vaccines catch-up', 'psi', 'CommCare', 'Planned', ['Turkana', 'Garissa'], [['2027-02-15', '2027-02-21']]],
  ['ETH-2027 SMC with vitamin A', 'ETH', 'malaria', 'SMC and vitamin A together', 'mc', 'HCM Console', 'Planned', ['Amhara'], [['2027-01-25', '2027-01-30']]],
  ['NGA-2026-10 nOPV2 sNID', 'NGA', 'polio', 'nOPV2', 'crs', 'HCM Console', 'Confirmed', ['Kano', 'Borno'], [['2026-10-17', '2026-10-20'], ['2026-11-14', '2026-11-17']]],
  ['NGA-2027-01 nOPV2 sNID', 'NGA', 'polio', 'nOPV2', 'crs', 'HCM Console', 'Confirmed', ['Kano', 'Katsina', 'Sokoto'], [['2027-01-16', '2027-01-19'], ['2027-02-20', '2027-02-23']]],
  ['NGA-2027 MNCH week, vitamin A', 'NGA', 'vita', 'Vitamin A and deworming', 'chai', 'DHIS2', 'Planned', ['Kano', 'Katsina'], [['2027-01-18', '2027-01-22']]],
  ['NGA-2027 Measles-rubella catch-up', 'NGA', 'measles', 'MR vaccine', 'psi', 'HCM Console', 'Planned', ['Borno', 'Kebbi'], [['2027-03-08', '2027-03-17']]],
  ['NGA-2027 ITN mass campaign', 'NGA', 'malaria', 'Bed nets (ITN)', 'gbm', 'HCM Console', 'Confirmed', ['Sokoto', 'Kebbi'], [['2027-04-12', '2027-04-25']]],
  ['NGA-2026 LF and oncho MDA', 'NGA', 'ntd', 'Ivermectin and albendazole', 'mc', 'CommCare', 'Confirmed', ['Zamfara', 'Sokoto'], [['2026-12-07', '2026-12-30']]],
  ['NGA-2027 SMC', 'NGA', 'malaria', 'Seasonal malaria chemoprevention', 'mc', 'HCM Console', 'Planned', ['Kano', 'Katsina', 'Zamfara'], [['2027-07-05', '2027-07-08'], ['2027-08-02', '2027-08-05'], ['2027-08-30', '2027-09-02'], ['2027-09-27', '2027-09-30']]],

  ['TCD-2027-01 nOPV2 sNID', 'TCD', 'polio', 'nOPV2', 'crs', 'HCM Console', 'Confirmed', ["N'Djamena", 'Mayo-Kebbi Est'], [['2027-01-11', '2027-01-14'], ['2027-02-15', '2027-02-18']], 'TCD-2027-01 Deworming sNID'],
  ['TCD-2027-01 Deworming sNID', 'TCD', 'ntd', 'Albendazole (deworming)', 'psi', 'Reveal', 'Planned', ["N'Djamena", 'Mayo-Kebbi Est'], [['2027-01-11', '2027-01-14']], 'TCD-2027-01 nOPV2 sNID'],
  ['TCD-2026 Measles outbreak response', 'TCD', 'measles', 'Measles vaccine', 'psi', 'Non-digital', 'Confirmed', ['Ouaddaï'], [['2026-12-14', '2026-12-28']]],

  ['NER-2027 bOPV sNID', 'NER', 'polio', 'bOPV', 'crs', 'HCM Console', 'Confirmed', ['Maradi', 'Zinder'], [['2027-01-25', '2027-01-28'], ['2027-02-22', '2027-02-25'], ['2027-03-22', '2027-03-25']]],
  ['NER-2027 Measles-rubella', 'NER', 'measles', 'MR vaccine', 'psi', 'DHIS2', 'Planned', ['Maradi', 'Zinder', 'Tahoua'], [['2027-02-01', '2027-02-10']]],
  ['NER-2027 ITN campaign', 'NER', 'malaria', 'Bed nets (ITN)', 'chai', 'HCM Console', 'Planned', ['Tahoua', 'Dosso'], [['2027-05-03', '2027-05-16']]],

  ['CMR-2027 Far North nOPV2', 'CMR', 'polio', 'nOPV2', 'crs', 'HCM Console', 'Confirmed', ['Maroua', 'Mokolo', 'Kousseri'], [['2027-02-08', '2027-02-11'], ['2027-03-08', '2027-03-11']]],
  ['CMR-2027 Far North measles', 'CMR', 'measles', 'Measles vaccine', 'psi', 'HCM Console', 'Planned', ['Maroua', 'Mokolo'], [['2027-02-15', '2027-02-24']]],
  ['CMR-2027 Far North vitamin A', 'CMR', 'vita', 'Vitamin A', 'chai', 'Non-digital', 'Planned', ['Maroua', 'Kousseri'], [['2027-02-09', '2027-02-13']]],
  ['CMR-2027 Far North oncho MDA', 'CMR', 'ntd', 'Ivermectin', 'undp', 'CommCare', 'Planned', ['Maroua', 'Mokolo'], [['2027-02-22', '2027-03-05']]],
  ['CMR-2027 ITN Far North', 'CMR', 'malaria', 'Bed nets (ITN)', 'mc', 'Reveal', 'Planned', ['Mokolo', 'Kousseri'], [['2027-03-15', '2027-03-28']]],

  ['KEN-2027-01 nOPV2 NID', 'KEN', 'polio', 'nOPV2', 'crs', 'HCM Console', 'Confirmed', ['Turkana', 'Garissa', 'Mandera', 'Nairobi'], [['2027-01-26', '2027-01-30']]],
  ['KEN-2027 School deworming', 'KEN', 'ntd', 'Praziquantel and albendazole', 'mc', 'DHIS2', 'Planned', ['Turkana'], [['2027-03-15', '2027-03-19']]],
  ['KEN-2027 Measles-rubella follow-up', 'KEN', 'measles', 'MR vaccine', 'undp', 'CommCare', 'Planned', ['Nairobi', 'Garissa'], [['2027-05-10', '2027-05-19']]],

  ['UGA-2027-01 nOPV2 NID', 'UGA', 'polio', 'nOPV2', 'crs', 'HCM Console', 'Confirmed', ['Kampala', 'Arua', 'Gulu', 'Moroto'], [['2027-01-26', '2027-01-29']]],
  ['UGA-2027 ITN universal coverage', 'UGA', 'malaria', 'Bed nets (ITN)', 'gbm', 'HCM Console', 'Planned', ['Arua', 'Gulu'], [['2027-06-07', '2027-06-20']]],

  ['ETH-2026-11 nOPV2 and bOPV sNID', 'ETH', 'polio', 'nOPV2 and bOPV', 'psi', 'HCM Console', 'Confirmed', ['Somali', 'Afar'], [['2026-11-21', '2026-11-24'], ['2026-12-19', '2026-12-22']]],
  ['ETH-2026 Measles outbreak response', 'ETH', 'measles', 'Measles vaccine', 'psi', 'Non-digital', 'Confirmed', ['Gambella'], [['2026-12-01', '2026-12-26']]],
  ['ETH-2027 Trachoma MDA', 'ETH', 'ntd', 'Azithromycin', 'undp', 'Reveal', 'Planned', ['Amhara'], [['2027-02-15', '2027-02-28']]],

  ['COD-2027-03 nOPV2 sNID', 'COD', 'polio', 'nOPV2', 'crs', 'HCM Console', 'Planned', ['Kinshasa', 'Tshopo', 'Kasaï'], [['2027-03-02', '2027-03-05'], ['2027-04-06', '2027-04-09']]],
  ['COD-2027 Measles catch-up', 'COD', 'measles', 'Measles vaccine', 'psi', 'DHIS2', 'Confirmed', ['Kinshasa', 'Tshopo'], [['2027-03-03', '2027-03-12']]],

  ['TZA-2027 Measles-rubella SIA', 'TZA', 'measles', 'MR vaccine', 'psi', 'HCM Console', 'Confirmed', ['Kinondoni', 'Ilala', 'Temeke'], [['2027-03-05', '2027-03-09']]],
  ['TZA-2027 Vitamin A round', 'TZA', 'vita', 'Vitamin A', 'chai', 'CommCare', 'Planned', ['Kinondoni', 'Ilala'], [['2027-03-07', '2027-03-11']]],
  ['TZA-2027 LF MDA', 'TZA', 'ntd', 'Ivermectin and albendazole', 'mc', 'Reveal', 'Planned', ['Kinondoni', 'Temeke'], [['2027-03-10', '2027-03-14']]],

  ['MOZ-2027 ITN campaign', 'MOZ', 'malaria', 'Bed nets (ITN)', 'chai', 'HCM Console', 'Confirmed', ['Nampula', 'Cabo Delgado'], [['2027-02-01', '2027-02-14']]],
  ['MOZ-2027 Malaria vaccine (R21) intro', 'MOZ', 'malaria', 'R21 malaria vaccine', 'gbm', 'HCM Console', 'Planned', ['Nampula', 'Zambézia'], [['2027-04-19', '2027-04-30']]],

  ['BFA-2027 SMC', 'BFA', 'malaria', 'Seasonal malaria chemoprevention', 'mc', 'HCM Console', 'Planned', ['Centre', 'Sahel', 'Hauts-Bassins'], [['2027-06-28', '2027-07-01'], ['2027-07-26', '2027-07-29'], ['2027-08-23', '2027-08-26'], ['2027-09-20', '2027-09-23']]],

  ['MLI-2027-01 bOPV sNID', 'MLI', 'polio', 'bOPV', 'crs', 'HCM Console', 'Confirmed', ['Bamako', 'Mopti'], [['2027-01-04', '2027-01-07']]],
  ['MLI-2027 Measles-rubella', 'MLI', 'measles', 'MR vaccine', 'psi', 'DHIS2', 'Planned', ['Bamako', 'Mopti'], [['2027-01-06', '2027-01-12']]],
  ['MLI-2027 SMC', 'MLI', 'malaria', 'Seasonal malaria chemoprevention', 'chai', 'HCM Console', 'Planned', ['Mopti', 'Ségou'], [['2027-07-05', '2027-07-08'], ['2027-08-02', '2027-08-05'], ['2027-08-30', '2027-09-02'], ['2027-09-27', '2027-09-30']]],

  ['PAK-2026-12 bOPV NID', 'PAK', 'polio', 'bOPV', 'crs', 'HCM Console', 'Confirmed', ['Karachi', 'Peshawar', 'Quetta'], [['2026-12-15', '2026-12-28'], ['2027-02-08', '2027-02-14']]],
  ['PAK-2027 Measles-rubella', 'PAK', 'measles', 'MR vaccine', 'undp', 'DHIS2', 'Planned', ['Karachi', 'Lahore'], [['2027-03-01', '2027-03-12']]],
  ['AFG-2027-01 bOPV sNID', 'AFG', 'polio', 'bOPV', 'crs', 'HCM Console', 'Confirmed', ['Kandahar', 'Helmand'], [['2027-01-18', '2027-01-21']]],
  ['IND-2027 Pulse polio NID', 'IND', 'polio', 'bOPV', 'undp', 'Non-digital', 'Confirmed', ['Uttar Pradesh', 'Bihar'], [['2027-03-07', '2027-03-11']]],
  ['IND-2026 LF MDA', 'IND', 'ntd', 'Ivermectin, DEC and albendazole', 'chai', 'CommCare', 'Confirmed', ['Bihar', 'Jharkhand'], [['2026-12-10', '2026-12-31']]],
  ['BGD-2027 Vitamin A week', 'BGD', 'vita', 'Vitamin A', 'chai', 'DHIS2', 'Planned', ['Dhaka', 'Chattogram'], [['2027-01-23', '2027-01-29']]],
  // busy-week sample: 10 more campaigns overlapping 21–27 Dec 2026, to test a crowded calendar
  ['NER-2026-12 Polio sNID', 'NER', 'polio', 'nOPV2', 'crs', 'HCM Console', 'Confirmed', ['Niamey', 'Zinder'], [['2026-12-19', '2026-12-24']]],
  ['CMR-2026-12 Measles catch-up', 'CMR', 'measles', 'Measles vaccine', 'psi', 'DHIS2', 'Confirmed', ['Far North'], [['2026-12-17', '2026-12-30']]],
  ['KEN-2026-12 Bed net distribution', 'KEN', 'malaria', 'Bed nets', 'mc', 'HCM Console', 'Confirmed', ['Kisumu', 'Siaya'], [['2026-12-14', '2027-01-08']]],
  ['UGA-2026-12 Vitamin A days', 'UGA', 'vita', 'Vitamin A', 'chai', 'CommCare', 'Confirmed', ['Gulu'], [['2026-12-21', '2026-12-25']]],
  ['COD-2026-12 Polio response', 'COD', 'polio', 'nOPV2', 'undp', 'HCM Console', 'Confirmed', ['Kinshasa', 'Kasai'], [['2026-12-20', '2026-12-29']]],
  ['TZA-2026-12 LF MDA', 'TZA', 'ntd', 'Ivermectin and albendazole', 'chai', 'DHIS2', 'Confirmed', ['Lindi'], [['2026-12-16', '2027-01-05']]],
  ['MOZ-2026-12 Bed net campaign', 'MOZ', 'malaria', 'Bed nets', 'gbm', 'HCM Console', 'Confirmed', ['Nampula', 'Zambezia'], [['2026-12-07', '2026-12-27']]],
  ['BFA-2026-12 SMC final cycle', 'BFA', 'malaria', 'SPAQ', 'mc', 'HCM Console', 'Confirmed', ['Centre-Nord'], [['2026-12-22', '2026-12-26']]],
  ['MLI-2026-12 Measles response', 'MLI', 'measles', 'Measles vaccine', 'psi', 'Non-digital', 'Confirmed', ['Mopti'], [['2026-12-18', '2026-12-28']]],
  ['AFG-2026-12 Polio sub-national', 'AFG', 'polio', 'bOPV', 'crs', 'HCM Console', 'Confirmed', ['Kabul', 'Nangarhar'], [['2026-12-21', '2026-12-24']]],
];

const UPDATED = ['2 hours ago', 'Yesterday', '3 days ago', '5 days ago', '1 week ago', '2 weeks ago'];

export const CAMPAIGNS: Campaign[] = ROWS.map((r, i) => ({
  id: r[0],
  code: r[0].split(' ')[0],
  name: r[0].split(' ').slice(1).join(' '),
  country: r[1],
  disease: r[2],
  intervention: r[3],
  partner: r[4],
  source: r[5],
  // Campaigns set up in the HCM Console are confirmed.
  stage: r[5] === 'HCM Console' ? 'Confirmed' : r[6],
  districts: r[7],
  rounds: r[8].map(([start, end]) => ({ start, end })),
  integrated: r[9],
  updated: r[10] ?? UPDATED[(i * 7) % UPDATED.length],
  reported: r[5] === 'Non-digital' ? REPORTED[r[0]] : undefined,
}));

/* ---------------- campaigns the signed-in organisation added ---------------- */

/** Initials on the organisation's colour, for an organisation with no logo. */
const initialsLogo = (name: string) => {
  const ini = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 48"><rect width="120" height="48" rx="6" fill="#FBEEE8"/><text x="60" y="32" text-anchor="middle" font-family="Roboto,Arial,sans-serif" font-size="22" font-weight="700" fill="#A33E0B">${ini}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
};

const MINE_SOURCE: Record<string, Source> = { hcm: 'HCM Console', dhis2: 'DHIS2', commcare: 'CommCare', reveal: 'Reveal', file: 'Non-digital', manual: 'Non-digital' };

/**
 * Puts the campaigns added on "My Campaigns" (kept in this browser) onto the
 * calendar, under the organisation's name and logo. Safe to call again: it
 * replaces what it added last time, so edits show up.
 */
export function syncMine() {
  let raw: { profile?: { org?: string; logo?: string }; campaigns?: { id: string; platform: string; name: string; country: string; disease: DiseaseKey; also?: DiseaseKey[]; start: string; end: string; places: string; stage?: string; events?: { name: string; start: string; end: string }[] }[] } = {};
  try {
    raw = JSON.parse(localStorage.getItem('hcc-my-v1') || '{}');
  } catch {
    raw = {};
  }
  for (let i = CAMPAIGNS.length - 1; i >= 0; i--) if (CAMPAIGNS[i].partner === 'mine') CAMPAIGNS.splice(i, 1);
  const at = PARTNERS.findIndex((p) => p.id === 'mine');
  if (at >= 0) PARTNERS.splice(at, 1);
  const list = raw.campaigns ?? [];
  if (!list.length) return;
  const org = raw.profile?.org?.trim() || 'My organisation';
  PARTNERS.push({ id: 'mine', name: org, short: org, colour: '#C84C0E', logo: raw.profile?.logo || initialsLogo(org) });
  for (const m of list) {
    if (!COUNTRIES.some((c) => c.code === m.country)) continue;
    CAMPAIGNS.push({
      id: m.id,
      code: `${m.country}-${m.start.slice(0, 4)}`,
      name: m.name,
      country: m.country,
      disease: m.disease,
      ...(m.also?.length ? { also: m.also } : {}),
      intervention: '',
      partner: 'mine',
      source: MINE_SOURCE[m.platform] ?? 'Non-digital',
      stage: m.stage === 'Planning' && MINE_SOURCE[m.platform] !== 'HCM Console' ? 'Planned' : 'Confirmed',
      ...(m.events?.length ? { reported: m.events.map((e) => ({ start: e.start, end: e.end, what: e.name })) } : {}),
      districts: m.places.split(',').map((x) => x.trim()).filter(Boolean),
      rounds: [{ start: m.start, end: m.end }],
      updated: 'Just now',
    });
  }
}
syncMine();

/* ---------------- dates ---------------- */

const DAY = 86_400_000;
export const toDay = (iso: string) => Math.round(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / DAY);
export const fromDay = (n: number) => new Date(n * DAY);
export const todayDay = () => {
  const d = new Date();
  return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY);
};
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const monthName = (m: number) => MONTHS[m];
export function fmt(n: number, withYear = true) {
  const d = fromDay(n);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}${withYear ? ` ${d.getUTCFullYear()}` : ''}`;
}
export function fmtRange(a: number, b: number) {
  const da = fromDay(a), db = fromDay(b);
  if (a === b) return fmt(a);
  if (da.getUTCFullYear() !== db.getUTCFullYear()) return `${fmt(a)} – ${fmt(b)}`;
  if (da.getUTCMonth() === db.getUTCMonth()) return `${da.getUTCDate()}–${db.getUTCDate()} ${MONTHS[db.getUTCMonth()]} ${db.getUTCFullYear()}`;
  return `${fmt(a, false)} – ${fmt(b)}`;
}

export const span = (c: Campaign) => ({
  start: Math.min(...c.rounds.map((r) => toDay(r.start))),
  end: Math.max(...c.rounds.map((r) => toDay(r.end))),
});

/** Ongoing and Completed come from the dates; Planned and Confirmed are the owner's stage. */
export function statusOf(c: Campaign, today = todayDay()): Status {
  const { start, end } = span(c);
  if (end < today) return 'Completed';
  if (c.rounds.some((r) => toDay(r.start) <= today && today <= toDay(r.end))) return 'Ongoing';
  if (start <= today) return 'Ongoing';
  return c.stage;
}
export const isLive = (c: Campaign, today = todayDay()) => c.rounds.some((r) => toDay(r.start) <= today && today <= toDay(r.end));

/* ---------------- overlap check (rules from the overlap-cases sheet) ---------------- */

const COMBINABLE: [DiseaseKey, DiseaseKey][] = [
  ['polio', 'vita'], ['polio', 'measles'], ['polio', 'ntd'], ['measles', 'vita'], ['measles', 'ntd'], ['vita', 'ntd'], ['malaria', 'vita'],
];
const combinable = (a: DiseaseKey, b: DiseaseKey) => COMBINABLE.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

export type Flag = {
  a: string;
  b: string;
  kind: 'combine' | 'same';
  score: number;
  strength: 'Strong match' | 'Good match';
  place: number;
  dates: number;
  intervention: number;
  sharedAreas: string[];
  sharedDays: number;
  window: { start: number; end: number };
};

export const WINDOW_DAYS = 14;

export function findFlags(list: Campaign[], today = todayDay()): Flag[] {
  const out: Flag[] = [];
  const live = list.filter((c) => statusOf(c, today) !== 'Completed');
  for (let i = 0; i < live.length; i++)
    for (let j = i + 1; j < live.length; j++) {
      const A = live[i], B = live[j];
      if (A.country !== B.country) continue;
      const same = A.disease === B.disease;
      if (!same && !combinable(A.disease, B.disease)) continue;
      const shared = A.districts.filter((d) => B.districts.includes(d));
      if (!shared.length) continue;
      const union = new Set([...A.districts, ...B.districts]).size;
      const settledA = statusOf(A, today) !== 'Planned', settledB = statusOf(B, today) !== 'Planned';
      let best: Flag | null = null;
      for (const ra of A.rounds)
        for (const rb of B.rounds) {
          const as = toDay(ra.start), ae = toDay(ra.end), bs = toDay(rb.start), be = toDay(rb.end);
          const sharedDays = Math.max(0, Math.min(ae, be) - Math.max(as, bs) + 1);
          const gap = sharedDays ? 0 : Math.max(as, bs) - Math.min(ae, be) - 1;
          if (!sharedDays && Math.abs(as - bs) > WINDOW_DAYS && gap > WINDOW_DAYS) continue;
          if (!sharedDays && settledA && settledB) continue;
          const unionDays = Math.max(ae, be) - Math.min(as, bs) + 1;
          const place = Math.round((40 * shared.length) / union);
          const dates = Math.round((30 * sharedDays) / unionDays);
          const score = place + dates + 30;
          if (score < 60 || (best && best.score >= score)) continue;
          best = {
            a: A.id, b: B.id, kind: same ? 'same' : 'combine', score,
            strength: score >= 80 ? 'Strong match' : 'Good match',
            place, dates, intervention: 30, sharedAreas: shared, sharedDays,
            window: { start: Math.min(as, bs), end: Math.max(ae, be) },
          };
        }
      if (best) out.push(best);
    }
  return out.sort((x, y) => y.score - x.score);
}

/**
 * Neutral "also in these areas" list, following the Hackathon Cases sheet:
 * only Planned, Confirmed or Ongoing campaigns; never rounds of the same campaign
 * (same partner, same name); and two settled campaigns with no shared day are left out.
 */
export function alsoHere(c: Campaign, list: Campaign[], today = todayDay()) {
  const stC = statusOf(c, today);
  if (stC === 'Completed') return [];
  const a = span(c);
  return list
    .filter((o) => o.id !== c.id && o.country === c.country && o.districts.some((d) => c.districts.includes(d)))
    .filter((o) => statusOf(o, today) !== 'Completed')
    .filter((o) => !(o.partner === c.partner && o.name === c.name))
    .map((o) => {
      const b = span(o);
      const shared = Math.max(0, Math.min(a.end, b.end) - Math.max(a.start, b.start) + 1);
      const gap = shared ? 0 : Math.max(a.start, b.start) - Math.min(a.end, b.end) - 1;
      const settled = stC !== 'Planned' && statusOf(o, today) !== 'Planned';
      return { o, shared, gap, settled, areas: o.districts.filter((d) => c.districts.includes(d)) };
    })
    .filter((x) => x.shared > 0 || (!x.settled && x.gap <= WINDOW_DAYS))
    .sort((x, y) => span(x.o).start - span(y.o).start);
}

/** Areas with 5 or more campaigns in one month. */
export function busyAreas(list: Campaign[]) {
  const count = new Map<string, Set<string>>();
  for (const c of list)
    for (const r of c.rounds)
      for (let d = toDay(r.start); d <= toDay(r.end); d++) {
        const dt = fromDay(d);
        for (const area of c.districts) {
          const key = `${c.country}|${area}|${dt.getUTCFullYear()}-${dt.getUTCMonth()}`;
          if (!count.has(key)) count.set(key, new Set());
          count.get(key)!.add(c.id);
        }
      }
  const out: { country: string; area: string; month: string; n: number }[] = [];
  for (const [k, set] of count)
    if (set.size >= 5) {
      const [country, area, ym] = k.split('|');
      const [y, m] = ym.split('-').map(Number);
      out.push({ country, area, month: `${MONTHS[m]} ${y}`, n: set.size });
    }
  return out;
}

/* ---------------- exports ---------------- */

const icsDate = (iso: string, add = 0) => {
  const d = fromDay(toDay(iso) + add);
  return `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;
};
const icsText = (s: string) => s.replace(/\\/g, '\\\\').replace(/[,;]/g, (m) => `\\${m}`).replace(/\n/g, '\\n');

export function toIcs(list: Campaign[]) {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Shared Health Campaign Calendar//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Health campaigns'];
  for (const c of list)
    c.rounds.forEach((r, i) => {
      const round = c.rounds.length > 1 ? ` (round ${i + 1})` : '';
      lines.push(
        'BEGIN:VEVENT',
        `UID:${c.code}-${i + 1}@shared-campaign-calendar`,
        `DTSTAMP:${stamp}`,
        `DTSTART;VALUE=DATE:${icsDate(r.start)}`,
        `DTEND;VALUE=DATE:${icsDate(r.end, 1)}`,
        `SUMMARY:${icsText(`${c.name}${round}`)}`,
        `LOCATION:${icsText(`${c.districts.join(', ')}, ${countryOf(c.country).name}`)}`,
        `DESCRIPTION:${icsText(`${c.intervention}. Run by ${partnerOf(c.partner).name}. Source: ${c.source}.`)}`,
        'END:VEVENT',
      );
    });
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function toCsv(list: Campaign[]) {
  const head = ['Code', 'Campaign', 'Country', 'Boundaries', 'Disease', 'Intervention', 'Organisation', 'Source', 'Status', 'Start', 'End', 'Rounds'];
  const q = (s: string | number) => `"${String(s).replace(/"/g, '""')}"`;
  const rows = list.map((c) => {
    const s = span(c);
    return [c.code, c.name, countryOf(c.country).name, c.districts.join('; '), diseaseOf(c.disease).label, c.intervention, partnerOf(c.partner).name, c.source, statusOf(c), fmt(s.start), fmt(s.end), c.rounds.length].map(q).join(',');
  });
  return [head.map(q).join(','), ...rows].join('\r\n');
}

export function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ---------------- add one round to Google Calendar or Outlook ---------------- */

const isoPlus = (iso: string, add: number) => {
  const d = fromDay(toDay(iso) + add);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
};
const eventText = (c: Campaign, i: number) => ({
  title: `${c.name}${c.rounds.length > 1 ? ` (round ${i + 1})` : ''}`,
  place: `${c.districts.join(', ')}, ${countryOf(c.country).name}`,
  body: `${c.intervention}. Run by ${partnerOf(c.partner).name}. Source: ${c.source}.`,
});

export function googleCalUrl(c: Campaign, i: number) {
  const r = c.rounds[i], t = eventText(c, i);
  const q = new URLSearchParams({ action: 'TEMPLATE', text: t.title, dates: `${icsDate(r.start)}/${icsDate(r.end, 1)}`, location: t.place, details: t.body });
  return `https://calendar.google.com/calendar/render?${q}`;
}

export function outlookCalUrl(c: Campaign, i: number) {
  const r = c.rounds[i], t = eventText(c, i);
  const q = new URLSearchParams({ path: '/calendar/action/compose', rru: 'addevent', subject: t.title, startdt: r.start, enddt: isoPlus(r.end, 1), allday: 'true', location: t.place, body: t.body });
  return `https://outlook.live.com/calendar/0/deeplink/compose?${q}`;
}

/* ---------------- inside an HCM Console campaign: cycles and deliveries ---------------- */

/** HCM Console sends each cycle with its delivery dates. Sample: a cycle's days split into up to 3 deliveries. */
export function cyclesOf(c: Campaign) {
  return c.rounds.map((r) => {
    const s = toDay(r.start), e = toDay(r.end), len = e - s + 1, n = Math.min(3, len);
    const deliveries = Array.from({ length: n }, (_, i) => {
      const a = s + Math.floor((i * len) / n), b = s + Math.floor(((i + 1) * len) / n) - 1;
      return { s: a, e: b };
    });
    return { s, e, deliveries };
  });
}

/* ---------------- the kind of campaign, in plain words, for card titles ---------------- */

export function kindOf(c: Campaign) {
  const i = c.intervention;
  if (/OPV/.test(i)) return 'Polio vaccination';
  if (i === 'Seasonal malaria chemoprevention') return 'Seasonal malaria chemoprevention';
  if (/R21/.test(i)) return 'Malaria vaccination';
  if (/ITN/.test(i)) return 'Bed net distribution';
  if (i === 'MR vaccine') return 'Measles-rubella vaccination';
  if (i === 'Measles vaccine') return 'Measles vaccination';
  if (i === 'Vitamin A and deworming') return 'Vitamin A and deworming';
  if (/Vitamin A/.test(i)) return 'Vitamin A supplementation';
  if (/Azithromycin/.test(i)) return 'Trachoma treatment';
  if (i === 'Praziquantel') return 'Schistosomiasis treatment';
  if (/Praziquantel/.test(i) || /deworming/.test(i)) return 'Deworming';
  if (/Routine vaccines/.test(i)) return 'Immunisation week';
  if (i === 'SMC and vitamin A together') return 'SMC with vitamin A';
  if (i === 'Ivermectin') return 'River blindness treatment';
  if (/Ivermectin/.test(i)) return 'Medicine for river blindness and LF';
  return c.name;
}

/** A co-delivered campaign counts under each of its diseases. */
export const diseasesOf = (c: Campaign): DiseaseKey[] => [c.disease, ...(c.also ?? [])];
export const hasDisease = (c: Campaign, k: DiseaseKey) => c.disease === k || !!c.also?.includes(k);
