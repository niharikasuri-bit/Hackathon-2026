/**
 * Kalenda, the calendar helper. It answers from the campaigns on this calendar only:
 * it reads the country, disease and dates out of the question, then shows what it found
 * as a short sentence and a card of dated rows. "Listen" reads the answer aloud.
 */
import { useEffect, useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { CAMPAIGNS, COUNTRIES, countryOf, hasDisease, diseaseOf, fromDay, kindOf, partnerOf, toDay, todayDay, type Campaign, type DiseaseKey } from './data';
import { DiseaseIcon } from './icons';

/* ---------------- words, in three languages ---------------- */

type Lang = 'en' | 'fr' | 'pt';
const LANGS: { code: Lang; short: string; name: string }[] = [
  { code: 'en', short: 'EN', name: 'English' },
  { code: 'fr', short: 'FR', name: 'Français' },
  { code: 'pt', short: 'PT', name: 'Português' },
];
const W = {
  en: {
    role: 'Your campaign calendar helper', lang: 'Language', reset: 'Start a new chat', close: 'Close',
    hello: (g: string, place: string | null) => `${g}! Ask me what is happening on the calendar${place ? ` in ${place}` : ''}: which campaigns run, when, and who runs them.`,
    morning: 'Good morning', afternoon: 'Good afternoon', evening: 'Good evening',
    ask: (place: string | null) => (place ? `Ask about ${place}` : 'Ask about campaigns'),
    send: 'Send', mic: 'Ask by voice', micOff: 'Stop listening', listening: 'Listening…',
    checked: 'What I checked', listen: 'Listen', stop: 'Stop reading', good: 'Helpful', bad: 'Not helpful', thanks: 'Thanks for telling me.',
    all: (n: number) => `All ${n} ${n === 1 ? 'campaign' : 'campaigns'}`,
    campaigns: (n: number) => `${n} ${n === 1 ? 'campaign' : 'campaigns'}`,
    begins: 'Begins', lastDay: 'Last day', running: (until: string) => `Running, until ${until}`, round: (k: number, until: string) => `Round ${k}, until ${until}`,
    everywhere: 'all countries',
    sum: (place: string, from: string, to: string, on: number, begin: number, end: number) =>
      `In ${place}, from ${from} to ${to}: ${on} ${on === 1 ? 'campaign' : 'campaigns'} on, ${begin} ${begin === 1 ? 'begins' : 'begin'} and ${end} ${end === 1 ? 'ends' : 'end'}.`,
    sumToday: (place: string, n: number) => (n ? `In ${place} today: ${n} ${n === 1 ? 'campaign is' : 'campaigns are'} running.` : `In ${place}, no campaign is running today.`),
    none: (place: string, from: string, to: string) => `In ${place}, from ${from} to ${to}, there are no campaigns on the calendar.`,
    next: (place: string, name: string, date: string) => `The next campaign in ${place} is ${name}, starting on ${date}.`,
    noNext: (place: string) => `There is no campaign coming up in ${place} on the calendar.`,
    who: (place: string, n: number) => `In ${place}, ${n} ${n === 1 ? 'organisation runs' : 'organisations run'} the campaigns on the calendar.`,
    checkedText: (place: string, dz: string, from: string, to: string) => `Campaigns on this calendar in ${place}, for ${dz}, from ${from} to ${to}.`,
    allDz: 'all diseases',
    suggest: (place: string | null) => (place
      ? [`What is running in ${place} today?`, `When is the next campaign in ${place}?`, `Who runs campaigns in ${place}?`]
      : ['Which campaigns are running today?', 'Polio campaigns in January', 'Who runs campaigns in Nigeria?']),
    moved: (place: string | null) => (place ? `You are now looking at ${place}. I will answer about its campaigns.` : 'You are now looking at all countries.'),
  },
  fr: {
    role: 'Votre aide pour le calendrier des campagnes', lang: 'Langue', reset: 'Nouvelle conversation', close: 'Fermer',
    hello: (g: string, place: string | null) => `${g} ! Demandez-moi ce qui se passe dans le calendrier${place ? ` au ${place}` : ''} : quelles campagnes, quand, et qui les mène.`,
    morning: 'Bonjour', afternoon: 'Bon après-midi', evening: 'Bonsoir',
    ask: (place: string | null) => (place ? `Question sur ${place}` : 'Question sur les campagnes'),
    send: 'Envoyer', mic: 'Poser la question à voix haute', micOff: 'Arrêter l’écoute', listening: 'J’écoute…',
    checked: 'Ce que j’ai vérifié', listen: 'Écouter', stop: 'Arrêter la lecture', good: 'Utile', bad: 'Pas utile', thanks: 'Merci de votre avis.',
    all: (n: number) => `Les ${n} campagnes`,
    campaigns: (n: number) => `${n} campagne${n === 1 ? '' : 's'}`,
    begins: 'Début', lastDay: 'Dernier jour', running: (until: string) => `En cours, jusqu’au ${until}`, round: (k: number, until: string) => `Tour ${k}, jusqu’au ${until}`,
    everywhere: 'tous les pays',
    sum: (place: string, from: string, to: string, on: number, begin: number, end: number) =>
      `${place}, du ${from} au ${to} : ${on} campagne${on === 1 ? '' : 's'}, ${begin} commence${begin === 1 ? '' : 'nt'} et ${end} se termine${end === 1 ? '' : 'nt'}.`,
    sumToday: (place: string, n: number) => (n ? `${place}, aujourd’hui : ${n} campagne${n === 1 ? '' : 's'} en cours.` : `${place} : aucune campagne en cours aujourd’hui.`),
    none: (place: string, from: string, to: string) => `${place}, du ${from} au ${to} : aucune campagne dans le calendrier.`,
    next: (place: string, name: string, date: string) => `La prochaine campagne (${place}) est ${name}, à partir du ${date}.`,
    noNext: (place: string) => `Aucune campagne à venir (${place}) dans le calendrier.`,
    who: (place: string, n: number) => `${place} : ${n} organisation${n === 1 ? '' : 's'} mène${n === 1 ? '' : 'nt'} les campagnes du calendrier.`,
    checkedText: (place: string, dz: string, from: string, to: string) => `Campagnes de ce calendrier, ${place}, pour ${dz}, du ${from} au ${to}.`,
    allDz: 'toutes les maladies',
    suggest: (place: string | null) => (place
      ? [`Que se passe-t-il au ${place} aujourd’hui ?`, `Prochaine campagne au ${place} ?`, `Qui mène les campagnes au ${place} ?`]
      : ['Quelles campagnes sont en cours aujourd’hui ?', 'Campagnes polio en janvier', 'Qui mène les campagnes au Nigeria ?']),
    moved: (place: string | null) => (place ? `Vous regardez maintenant ${place}.` : 'Vous regardez maintenant tous les pays.'),
  },
  pt: {
    role: 'O seu assistente do calendário de campanhas', lang: 'Idioma', reset: 'Nova conversa', close: 'Fechar',
    hello: (g: string, place: string | null) => `${g}! Pergunte-me o que acontece no calendário${place ? ` em ${place}` : ''}: que campanhas, quando e quem as faz.`,
    morning: 'Bom dia', afternoon: 'Boa tarde', evening: 'Boa noite',
    ask: (place: string | null) => (place ? `Pergunte sobre ${place}` : 'Pergunte sobre campanhas'),
    send: 'Enviar', mic: 'Perguntar por voz', micOff: 'Parar de ouvir', listening: 'A ouvir…',
    checked: 'O que verifiquei', listen: 'Ouvir', stop: 'Parar a leitura', good: 'Útil', bad: 'Não útil', thanks: 'Obrigado pela sua opinião.',
    all: (n: number) => `Todas as ${n} campanhas`,
    campaigns: (n: number) => `${n} campanha${n === 1 ? '' : 's'}`,
    begins: 'Começa', lastDay: 'Último dia', running: (until: string) => `Em curso, até ${until}`, round: (k: number, until: string) => `Ronda ${k}, até ${until}`,
    everywhere: 'todos os países',
    sum: (place: string, from: string, to: string, on: number, begin: number, end: number) =>
      `Em ${place}, de ${from} a ${to}: ${on} campanha${on === 1 ? '' : 's'}, ${begin} começa${begin === 1 ? '' : 'm'} e ${end} termina${end === 1 ? '' : 'm'}.`,
    sumToday: (place: string, n: number) => (n ? `Em ${place} hoje: ${n} campanha${n === 1 ? '' : 's'} em curso.` : `Em ${place}, nenhuma campanha em curso hoje.`),
    none: (place: string, from: string, to: string) => `Em ${place}, de ${from} a ${to}, não há campanhas no calendário.`,
    next: (place: string, name: string, date: string) => `A próxima campanha em ${place} é ${name}, a partir de ${date}.`,
    noNext: (place: string) => `Não há campanhas futuras em ${place} no calendário.`,
    who: (place: string, n: number) => `Em ${place}, ${n} organizaç${n === 1 ? 'ão faz' : 'ões fazem'} as campanhas do calendário.`,
    checkedText: (place: string, dz: string, from: string, to: string) => `Campanhas deste calendário em ${place}, para ${dz}, de ${from} a ${to}.`,
    allDz: 'todas as doenças',
    suggest: (place: string | null) => (place
      ? [`O que está a decorrer em ${place} hoje?`, `Qual é a próxima campanha em ${place}?`, `Quem faz campanhas em ${place}?`]
      : ['Que campanhas estão a decorrer hoje?', 'Campanhas de pólio em janeiro', 'Quem faz campanhas na Nigéria?']),
    moved: (place: string | null) => (place ? `Está agora a ver ${place}.` : 'Está agora a ver todos os países.'),
  },
};
type Words = (typeof W)['en'];

const LOCALE: Record<Lang, string> = { en: 'en-GB', fr: 'fr-FR', pt: 'pt-PT' };
const dayMonth = (n: number, l: Lang) => fromDay(n).toLocaleDateString(LOCALE[l], { day: 'numeric', month: 'short', timeZone: 'UTC' });
const longDate = (n: number, l: Lang) => fromDay(n).toLocaleDateString(LOCALE[l], { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const weekday = (n: number, l: Lang) => fromDay(n).toLocaleDateString(LOCALE[l], { weekday: 'short', timeZone: 'UTC' });

/* ---------------- reading the question ---------------- */

const MONTH_WORDS = [
  ['january', 'jan', 'janvier', 'janeiro'], ['february', 'feb', 'février', 'fevereiro'], ['march', 'mar', 'mars', 'março'],
  ['april', 'apr', 'avril', 'abril'], ['may', 'mai', 'maio'], ['june', 'jun', 'juin', 'junho'], ['july', 'jul', 'juillet', 'julho'],
  ['august', 'aug', 'août', 'agosto'], ['september', 'sep', 'sept', 'septembre', 'setembro'], ['october', 'oct', 'octobre', 'outubro'],
  ['november', 'nov', 'novembre', 'novembro'], ['december', 'dec', 'décembre', 'dezembro'],
];
const DISEASE_WORDS: Record<DiseaseKey, string[]> = {
  polio: ['polio', 'pólio'], measles: ['measles', 'rubella', 'rougeole', 'sarampo'], malaria: ['malaria', 'paludisme', 'smc', 'bed net', 'bednet'],
  ntd: ['ntd', 'river blindness', 'schisto', 'trachoma', 'lf', 'mda'], vita: ['vitamin a', 'vitamine a', 'vitamina a'],
};
const utcDay = (y: number, m: number, d: number) => Math.round(Date.UTC(y, m, d) / 86400000);

type Plan = { place: string | null; disease: DiseaseKey | null; from: number; to: number; mode: 'today' | 'range' | 'next' | 'who' };

function read(text: string, here: string | null, today: number): Plan {
  const t = ` ${text.toLowerCase()} `;
  const named = COUNTRIES.find((c) => t.includes(c.name.toLowerCase()));
  const place = named?.code ?? (/\b(everywhere|all countries|tous les pays|todos os países)\b/.test(t) ? null : here);
  const disease = (Object.keys(DISEASE_WORDS) as DiseaseKey[]).find((k) => DISEASE_WORDS[k].some((w) => new RegExp(`[^a-zà-ú]${w}[^a-zà-ú]`).test(t))) ?? null;
  const now = fromDay(today);
  const y0 = now.getUTCFullYear(), m0 = now.getUTCMonth();
  const year = Number(t.match(/\b(20\d\d)\b/)?.[1] ?? 0);
  const month = MONTH_WORDS.findIndex((ws) => ws.some((w) => new RegExp(`[^a-zà-ú]${w}[^a-zà-ú]`).test(t)));
  if (/\b(who|qui|quem)\b/.test(t)) return { place, disease, from: today, to: today + 365, mode: 'who' };
  if (/\b(next|upcoming|prochaine?|próxima)\b/.test(t) && month < 0) return { place, disease, from: today + 1, to: today + 730, mode: 'next' };
  if (month >= 0) {
    const y = year || (month < m0 ? y0 + 1 : y0);
    return { place, disease, from: utcDay(y, month, 1), to: utcDay(y, month + 1, 0), mode: 'range' };
  }
  if (/(this week|cette semaine|esta semana)/.test(t)) return { place, disease, from: today, to: today + 6, mode: 'range' };
  if (/(next month|mois prochain|próximo mês)/.test(t)) return { place, disease, from: utcDay(y0, m0 + 1, 1), to: utcDay(y0, m0 + 2, 0), mode: 'range' };
  if (/(this month|ce mois|este mês)/.test(t)) return { place, disease, from: utcDay(y0, m0, 1), to: utcDay(y0, m0 + 1, 0), mode: 'range' };
  if (/\b(today|now|running|aujourd|hoje)\b/.test(t)) return { place, disease, from: today, to: today, mode: 'today' };
  return { place, disease, from: today, to: today + 30, mode: 'range' };
}

/* ---------------- answering from the calendar ---------------- */

type Row = { day: number; c: Campaign; sub: string };
type Answer = { text: string; checked: string; rows: Row[]; count: number; place: string | null; orgs?: { name: string; n: number }[] };

function answer(p: Plan, w: Words, l: Lang): Answer {
  const placeName = p.place ? countryOf(p.place).name : w.everywhere;
  const pool = CAMPAIGNS.filter((c) => (!p.place || c.country === p.place) && (!p.disease || hasDisease(c, p.disease)));
  const checked = w.checkedText(placeName, p.disease ? diseaseOf(p.disease).label : w.allDz, longDate(p.from, l), longDate(p.to, l));
  if (p.mode === 'next') {
    const firsts = pool.flatMap((c) => c.rounds.map((r) => ({ c, s: toDay(r.start) }))).filter((x) => x.s >= p.from).sort((a, b) => a.s - b.s);
    const f = firsts[0];
    if (!f) return { text: w.noNext(placeName), checked, rows: [], count: 0, place: p.place };
    return { text: w.next(placeName, kindOf(f.c), longDate(f.s, l)), checked, rows: [{ day: f.s, c: f.c, sub: w.begins }], count: 1, place: p.place };
  }
  const rows: Row[] = [];
  const on = new Set<string>();
  let begin = 0, end = 0;
  for (const c of pool) {
    c.rounds.forEach((r, i) => {
      const s = toDay(r.start), e = toDay(r.end);
      if (e < p.from || s > p.to) return;
      on.add(c.id);
      const until = dayMonth(e, l);
      if (s >= p.from) { begin++; rows.push({ day: s, c, sub: c.rounds.length > 1 ? w.round(i + 1, until) : w.begins }); }
      if (e <= p.to && e !== s) { end++; rows.push({ day: e, c, sub: w.lastDay }); }
      if (s < p.from && e > p.to) rows.push({ day: p.from, c, sub: w.running(until) });
    });
  }
  rows.sort((a, b) => a.day - b.day);
  if (p.mode === 'who') {
    const by = new Map<string, number>();
    for (const c of pool) if (toDay(c.rounds[c.rounds.length - 1].end) >= p.from) by.set(partnerOf(c.partner).name, (by.get(partnerOf(c.partner).name) ?? 0) + 1);
    const orgs = [...by].map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n);
    return { text: w.who(placeName, orgs.length), checked, rows: [], count: on.size, place: p.place, orgs };
  }
  if (p.mode === 'today') return { text: w.sumToday(placeName, on.size), checked, rows, count: on.size, place: p.place };
  if (!on.size) return { text: w.none(placeName, longDate(p.from, l), longDate(p.to, l)), checked, rows, count: 0, place: p.place };
  return { text: w.sum(placeName, longDate(p.from, l), longDate(p.to, l), on.size, begin, end), checked, rows, count: on.size, place: p.place };
}

/* ---------------- the helper's face ---------------- */

/** A friendly helper face: blinks, looks at the pointer, waves on hover. Decorative: the buttons around it carry the names. */
function Buddy({ size = 56, waving = false }: { size?: number; waving?: boolean }) {
  const svg = useRef<SVGSVGElement>(null);
  const eyes = useRef<SVGGElement>(null);
  useEffect(() => {
    let raf = 0;
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = svg.current?.getBoundingClientRect();
        if (!r || !eyes.current) return;
        const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height * 0.45);
        const d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 200) * 1.8;
        eyes.current.setAttribute('transform', `translate(${((dx / d) * k).toFixed(2)} ${((dy / d) * k).toFixed(2)})`);
      });
    };
    window.addEventListener('pointermove', move);
    return () => { window.removeEventListener('pointermove', move); cancelAnimationFrame(raf); };
  }, []);
  return (
    <svg ref={svg} className={`pl-bud${waving ? ' is-waving' : ''}`} width={size} height={size} viewBox="0 0 64 64" aria-hidden focusable="false">
      <circle cx="32" cy="32" r="32" fill="#fbeee8" />
      <clipPath id="pl-bud-clip"><circle cx="32" cy="32" r="32" /></clipPath>
      <g clipPath="url(#pl-bud-clip)">
        <path d="M8 66c2-13 12-19 24-19s22 6 24 19z" fill="#0b4b66" />
        <path d="M27 47l5 6 5-6" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" />
        <rect x="28" y="38" width="8" height="9" rx="3" fill="#8d5524" />
        <circle cx="32" cy="28" r="13" fill="#a86b3c" />
        <path d="M18.6 28c-.6-10 5.6-16.4 13.4-16.4S46 18 45.4 28c-2.2-5.6-6.6-8.6-13.4-8.6S20.8 22.4 18.6 28z" fill="#2b1b12" />
        <circle cx="25" cy="33" r="2.2" fill="#e58b6b" opacity=".55" />
        <circle cx="39" cy="33" r="2.2" fill="#e58b6b" opacity=".55" />
        <g ref={eyes}><g className="pl-bud-blink"><circle cx="27" cy="28.5" r="1.9" fill="#1d1d1d" /><circle cx="37" cy="28.5" r="1.9" fill="#1d1d1d" /></g></g>
        <path d="M27.5 34c2.4 2.4 6.6 2.4 9 0" fill="none" stroke="#3a1f10" strokeWidth="1.6" strokeLinecap="round" />
      </g>
      <g className="pl-bud-hand"><path d="M50 52l5-11" stroke="#0b4b66" strokeWidth="4" strokeLinecap="round" /><circle cx="55.5" cy="39" r="3.6" fill="#a86b3c" /></g>
    </svg>
  );
}

/* ---------------- small icons ---------------- */

const Svg = ({ d, size = 20 }: { d: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden focusable="false"><path fill="currentColor" d={d} /></svg>
);
const I = {
  close: 'M19 6.4 17.6 5 12 10.6 6.4 5 5 6.4 10.6 12 5 17.6 6.4 19 12 13.4 17.6 19 19 17.6 13.4 12z',
  reset: 'M17.65 6.35A7.96 7.96 0 0 0 12 4a8 8 0 1 0 7.73 10h-2.08A6 6 0 1 1 12 6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z',
  send: 'M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z',
  mic: 'M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5.3-3a5.3 5.3 0 0 1-10.6 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-1.7z',
  up: 'M1 21h4V9H1v12zm22-11a2 2 0 0 0-2-2h-6.31l.95-4.57.03-.32a1.5 1.5 0 0 0-.44-1.06L14.17 1 7.59 7.59A1.98 1.98 0 0 0 7 9v10a2 2 0 0 0 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z',
  down: 'M15 3H6c-.83 0-1.54.5-1.84 1.22l-3.02 7.05A1.97 1.97 0 0 0 1 12v2a2 2 0 0 0 2 2h6.31l-.95 4.57-.03.32c0 .41.17.79.44 1.06L9.83 23l6.59-6.59c.36-.36.58-.86.58-1.41V5a2 2 0 0 0-2-2zm4 0v12h4V3h-4z',
  chev: 'M10 6 8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z',
  speak: 'M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 7.97v8.05A4.47 4.47 0 0 0 16.5 12zM14 3.23v2.06a7 7 0 0 1 0 13.42v2.06A9 9 0 0 0 14 3.23z',
};

/* ---------------- one answer ---------------- */

const MAX_ROWS = 6;

function AnswerCard({ a, w, l, onOpen }: { a: Answer; w: Words; l: Lang; onOpen: (place: string | null) => void }) {
  // While reading aloud, the bubble is highlighted and the word being spoken is marked.
  const [reading, setReading] = useState(false);
  const [word, setWord] = useState<[number, number] | null>(null);
  useEffect(() => () => { if (reading) window.speechSynthesis.cancel(); }, [reading]);
  const speak = () => {
    window.speechSynthesis.cancel();
    if (reading) { setReading(false); setWord(null); return; }
    const u = new SpeechSynthesisUtterance(a.text);
    u.lang = LOCALE[l];
    u.onboundary = (e) => {
      if (e.name && e.name !== 'word') return;
      const len = e.charLength || (a.text.slice(e.charIndex).match(/^\S+/)?.[0].length ?? 0);
      setWord([e.charIndex, e.charIndex + len]);
    };
    u.onend = u.onerror = () => { setReading(false); setWord(null); };
    setReading(true);
    window.speechSynthesis.speak(u);
  };
  const [vote, setVote] = useState<'' | 'up' | 'down'>('');
  const thanksRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => { if (vote) thanksRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [vote]);
  // Rows on the same day share one date cell.
  const days: { day: number; rows: Row[] }[] = [];
  for (const r of a.rows.slice(0, MAX_ROWS)) {
    const last = days[days.length - 1];
    if (last && last.day === r.day) last.rows.push(r);
    else days.push({ day: r.day, rows: [r] });
  }
  return (
    <div className="kl-answer">
      <p className={`kl-msg is-bot${reading ? ' is-reading' : ''}`}>
        {word ? <>{a.text.slice(0, word[0])}<mark className="kl-word">{a.text.slice(word[0], word[1])}</mark>{a.text.slice(word[1])}</> : a.text}
      </p>
      {(days.length > 0 || a.orgs?.length) ? (
        <div className="kl-card">
          <div className="kl-card-head">
            <strong>{a.place ? countryOf(a.place).name : w.everywhere}</strong>
            <span>{a.orgs ? `${a.orgs.length}` : w.campaigns(a.count)}</span>
          </div>
          {a.orgs ? (
            <ul className="kl-orgs">
              {a.orgs.slice(0, MAX_ROWS).map((o) => <li key={o.name}><span>{o.name}</span><span>{w.campaigns(o.n)}</span></li>)}
            </ul>
          ) : (
            <ul className="kl-days">
              {days.map((d) => (
                <li key={d.day}>
                  <span className="kl-date"><strong>{dayMonth(d.day, l)}</strong><span>{weekday(d.day, l)}</span></span>
                  <ul>
                    {d.rows.map((r, i) => {
                      const dz = diseaseOf(r.c.disease);
                      return (
                        <li key={i}>
                          <span className="kl-ic" style={{ color: dz.colour, background: dz.tint }}><DiseaseIcon k={r.c.disease} size={14} /></span>
                          <span><strong>{kindOf(r.c)}</strong><span>{r.sub}</span></span>
                        </li>
                      );
                    })}
                  </ul>
                </li>
              ))}
            </ul>
          )}
          {a.count > 0 && (
            <button type="button" className="kl-all" onClick={() => onOpen(a.place)}>
              <Svg d={I.chev} size={18} />{w.all(a.count)}
            </button>
          )}
        </div>
      ) : null}
      <div className="kl-tools">
        {'speechSynthesis' in window ? <button type="button" className="kl-listen" onClick={speak}><Svg d={I.speak} size={18} />{reading ? w.stop : w.listen}</button> : <span />}
        <span className="kl-tools-end">
          <button type="button" className={`kl-tool${vote === 'up' ? ' is-on' : ''}`} aria-label={w.good} title={w.good} aria-pressed={vote === 'up'} onClick={() => setVote(vote === 'up' ? '' : 'up')}><Svg d={I.up} size={18} /></button>
          <button type="button" className={`kl-tool${vote === 'down' ? ' is-on' : ''}`} aria-label={w.bad} title={w.bad} aria-pressed={vote === 'down'} onClick={() => setVote(vote === 'down' ? '' : 'down')}><Svg d={I.down} size={18} /></button>
        </span>
      </div>
      {vote && <p ref={thanksRef} className="kl-msg is-bot" role="status">{w.thanks}</p>}
    </div>
  );
}

/* ---------------- the chat ---------------- */

type Msg = { id: number; from: 'me' | 'bot'; text?: string; a?: Answer };
type Recognition = { lang: string; interimResults: boolean; start: () => void; stop: () => void; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null };
const getRecognition = (): (new () => Recognition) | null => {
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};

/** One fixed button, same spot on every screen. "Here" means the country on screen, if there is one. */
export function Assistant({ country }: { country: string | null }) {
  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState<Lang>('en');
  const [q, setQ] = useState('');
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [typing, setTyping] = useState(false);
  const [hover, setHover] = useState(false);
  const [listening, setListening] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const rec = useRef<Recognition | null>(null);
  const nid = useRef(1);
  const w = W[lang];
  const name = country ? countryOf(country).name : null;
  const hourWord = (() => { const h = new Date().getHours(); return h < 12 ? w.morning : h < 17 ? w.afternoon : w.evening; })();

  // When the screen changes, say so, so the person knows what "here" now means.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    setMsgs((m) => (m.length ? [...m, { id: nid.current++, from: 'bot', text: W[lang].moved(name) }] : m));
  }, [name]); // eslint-disable-line react-hooks/exhaustive-deps

  const send = (text: string) => {
    const t = text.trim();
    if (!t || typing) return;
    setMsgs((m) => [...m, { id: nid.current++, from: 'me', text: t }]);
    setQ('');
    setTyping(true);
    const a = answer(read(t, country, todayDay()), w, lang);
    setTimeout(() => { setTyping(false); setMsgs((m) => [...m, { id: nid.current++, from: 'bot', a }]); }, 600);
  };
  const ask = (e?: FormEvent) => { e?.preventDefault(); send(q); };
  const close = () => { setOpen(false); rec.current?.stop(); requestAnimationFrame(() => opener.current?.focus()); };
  const reset = () => { setMsgs([]); setQ(''); setTyping(false); input.current?.focus(); };
  const openCalendar = (place: string | null) => {
    sessionStorage.setItem('hcc-leave', '1');
    window.location.hash = place ? `#/view/country/${place}` : '#/view/all';
  };
  const Rec = getRecognition();
  const mic = () => {
    if (!Rec) return;
    if (listening) { rec.current?.stop(); return; }
    const r = new Rec();
    r.lang = LOCALE[lang];
    r.interimResults = true;
    r.onresult = (e) => setQ(Array.from(e.results).map((x) => x[0].transcript).join(' '));
    r.onend = () => { setListening(false); input.current?.focus(); };
    rec.current = r;
    setListening(true);
    r.start();
  };

  useEffect(() => {
    const el = log.current; if (!el) return;
    const mine = el.querySelectorAll<HTMLElement>(".kl-msg.is-me");
    const last = mine[mine.length - 1];
    el.scrollTo({ top: last && !typing ? Math.max(0, last.offsetTop - el.offsetTop - 12) : el.scrollHeight });
  }, [msgs, typing]);
  useEffect(() => {
    if (!open) return;
    input.current?.focus();
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const lastIsBot = msgs.length === 0 || msgs[msgs.length - 1].from === 'bot';
  let body: ReactNode = null;
  body = msgs.map((m) => (m.from === 'me'
    ? <p key={m.id} className="kl-msg is-me">{m.text}</p>
    : m.a ? <AnswerCard key={m.id} a={m.a} w={w} l={lang} onOpen={openCalendar} /> : <p key={m.id} className="kl-msg is-bot">{m.text}</p>));

  return (
    <div className="pl-assist">
      {open && (
        <form id="pl-ask" className="pl-ask kl" onSubmit={ask} role="dialog" aria-labelledby="pl-ask-h" lang={lang}>
          <div className="pl-ask-head kl-head">
            <Buddy size={40} waving={msgs.length === 0} />
            <div className="kl-who">
              <h2 id="pl-ask-h">Kalenda</h2>
              <span className="pl-ask-role">{w.role}</span>
            </div>
            <label className="kl-lang">
              <span className="pl-sr">{w.lang}</span>
              <select value={lang} onChange={(e) => setLang(e.target.value as Lang)}>
                {LANGS.map((x) => <option key={x.code} value={x.code} aria-label={x.name}>{x.short}</option>)}
              </select>
              <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden focusable="false"><path fill="currentColor" d="M7 10l5 5 5-5z" /></svg>
            </label>
            <button type="button" className="kl-icon" onClick={reset} aria-label={w.reset} title={w.reset}><Svg d={I.reset} /></button>
            <button type="button" className="kl-icon" onClick={close} aria-label={w.close} title={w.close}><Svg d={I.close} /></button>
          </div>
          <div className="pl-chat kl-chat" ref={log} aria-live="polite">
            <p className="kl-msg is-bot">{w.hello(hourWord, name)}</p>
            {body}
            {typing && <p className="kl-msg is-bot pl-typing"><span className="pl-sr">Typing</span><i aria-hidden /><i aria-hidden /><i aria-hidden /></p>}
            {!typing && lastIsBot && (
              <div className="pl-suggest" aria-label="Try asking">
                {w.suggest(name).map((t) => <button key={t} type="button" onClick={() => send(t)}>{t}</button>)}
              </div>
            )}
          </div>
          <div className="kl-ask-row">
            <div className="kl-field">
              <label htmlFor="pl-ask-in" className="pl-sr">{w.ask(name)}</label>
              <input id="pl-ask-in" ref={input} type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder={listening ? w.listening : w.ask(name)} autoComplete="off" />
              {Rec && (
                <button type="button" className={`kl-mic${listening ? ' is-on' : ''}`} onClick={mic} aria-label={listening ? w.micOff : w.mic} title={listening ? w.micOff : w.mic} aria-pressed={listening}>
                  <Svg d={I.mic} size={20} />
                </button>
              )}
            </div>
            <button type="submit" className={`kl-send${q.trim() ? '' : ' is-empty'}`} aria-label={w.send} title={w.send}><Svg d={I.send} /></button>
          </div>
        </form>
      )}
      <button ref={opener} type="button" className="pl-assist-open" hidden={open} aria-expanded={open} aria-controls="pl-ask"
        onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)} onFocus={() => setHover(true)} onBlur={() => setHover(false)}
        onClick={() => (open ? close() : setOpen(true))}>
        <Buddy size={44} waving={hover} />
        <span>Ask Kalenda</span>
      </button>
    </div>
  );
}
