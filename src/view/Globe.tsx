/**
 * Light, slowly turning globe. Each country with campaigns is filled with one
 * colour: the disease of the campaign running there today, or else of its next
 * one. Countries with a campaign running today pulse. Drag to turn it; hover or pick a country to
 * bring it to the front. Two-finger swipes on a trackpad also turn it. A button pauses the motion, and it starts paused for
 * people who ask for less motion. The canvas is hidden from screen readers:
 * the country search and the running-today list are the real controls.
 */
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { geoContains, geoDistance, geoGraticule10, geoOrthographic, geoPath } from 'd3-geo';
import type { ExtendedFeature } from 'd3-geo';
import { Ico } from './icons';

export type CountryInfo = { colour: string; live: boolean };
type Country = { code: string; name: string; lat: number; lng: number };
export type Feature = ExtendedFeature<GeoJSON.Polygon | GeoJSON.MultiPolygon, { iso: string; name: string }>;

let worldP: Promise<Feature[]> | null = null;
export const loadWorld = () =>
  (worldP ??= fetch(`${import.meta.env.BASE_URL}world-110m.json`).then((r) => r.json()).then((j) => j.features as Feature[]));

const HOME: [number, number] = [-18, -6]; // rotation that faces Africa
const SPEED = 7; // degrees a second
export function Globe({ countries, info, picked, hover, onHover, onPick, tip, turnOnHover = true }: {
  countries: Country[]; info: Map<string, CountryInfo>; picked: string | null; hover: string | null; turnOnHover?: boolean;
  onHover: (code: string | null) => void; onPick: (code: string) => void; tip: (code: string) => ReactNode;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const [world, setWorld] = useState<Feature[] | null>(null);
  const reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [playing, setPlaying] = useState(!reduce);
  const state = useRef({ rot: [...HOME] as [number, number], target: null as [number, number] | null, drag: null as null | { x: number; y: number; rot: [number, number]; moved: boolean; lx: number; ly: number; lt: number }, aim: null as [number, number] | null, vel: [0, 0] as [number, number], hold: 0 });
  const props = useRef({ info, picked, hover, playing, countries, onHover });
  props.current = { info, picked, hover, playing, countries, onHover };
  const onPickRef = useRef(onPick);
  onPickRef.current = onPick;

  useEffect(() => { loadWorld().then(setWorld).catch(() => setWorld([])); }, []);

  // Bring the picked or hovered country to the front.
  useEffect(() => {
    const code = (turnOnHover ? hover : null) ?? picked;
    const ct = code ? countries.find((c) => c.code === code) : null;
    state.current.target = ct ? [-ct.lng, -Math.max(-30, Math.min(30, ct.lat))] : null;
  }, [hover, picked, countries, turnOnHover]);

  useEffect(() => {
    const cv = canvas.current;
    if (!cv || !world) return;
    const ctx = cv.getContext('2d')!;
    let raf = 0, last = performance.now(), size = 0, dpr = 1;
    const fit = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      size = cv.clientWidth;
      cv.width = cv.height = Math.round(size * dpr);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(cv);
    const grat = geoGraticule10();

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const st = state.current, pr = props.current;
      if (st.target) {
        // ease towards the country, taking the short way round
        const dl = ((st.target[0] - st.rot[0] + 540) % 360) - 180;
        const dp = st.target[1] - st.rot[1];
        const k = Math.min(1, dt * 4);
        st.rot = [st.rot[0] + dl * k, st.rot[1] + dp * k];
      } else if (st.aim) {
        // turn to the spot that was clicked, then carry on
        const dl = ((st.aim[0] - st.rot[0] + 540) % 360) - 180, dp = st.aim[1] - st.rot[1];
        const k = Math.min(1, dt * 3.5);
        st.rot = [st.rot[0] + dl * k, st.rot[1] + dp * k];
        if (Math.abs(dl) < .3 && Math.abs(dp) < .3) st.aim = null;
      } else if (!st.drag && (Math.abs(st.vel[0]) > .5 || Math.abs(st.vel[1]) > .5)) {
        // keep spinning after a flick, slowing down
        st.rot = [st.rot[0] + st.vel[0] * dt, Math.max(-60, Math.min(60, st.rot[1] + st.vel[1] * dt))];
        const f = Math.pow(.15, dt);
        st.vel = [st.vel[0] * f, st.vel[1] * f];
      } else if (pr.playing && !st.drag && now > st.hold) {
        st.vel = [0, 0];
        st.rot = [st.rot[0] + SPEED * dt, st.rot[1] + (HOME[1] - st.rot[1]) * Math.min(1, dt * .5)];
      }

      const r = (size / 2 - 6) * dpr;
      const proj = geoOrthographic().scale(r).translate([size * dpr / 2, size * dpr / 2]).rotate([st.rot[0], st.rot[1]]).clipAngle(90);
      const path = geoPath(proj, ctx);
      const focus = pr.hover ?? pr.picked;
      ctx.clearRect(0, 0, cv.width, cv.height);

      // sea, with a soft light from the top left
      const g = ctx.createRadialGradient(size * dpr * .38, size * dpr * .32, r * .1, size * dpr / 2, size * dpr / 2, r);
      g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#dcebf3');
      ctx.beginPath(); path({ type: 'Sphere' }); ctx.fillStyle = g; ctx.fill();
      ctx.beginPath(); path(grat); ctx.strokeStyle = 'rgba(11, 75, 102, .07)'; ctx.lineWidth = dpr; ctx.stroke();

      // Pass 1: fill every country. Pass 2: outline the countries with campaigns on top, so a neighbour's
      // white border drawn later never eats into their dark outline (it used to cut off corners).
      const marked: Feature[] = [];
      for (const f of world) {
        const inf = pr.info.get(f.properties.iso);
        ctx.beginPath(); path(f);
        if (!inf) { ctx.fillStyle = '#e3eaef'; ctx.fill(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = .6 * dpr; ctx.stroke(); continue; }
        ctx.globalAlpha = focus && focus !== f.properties.iso ? .35 : 1;
        ctx.fillStyle = inf.colour;
        ctx.fill();
        ctx.globalAlpha = 1;
        marked.push(f);
      }
      // Countries with campaigns get a dark outline as well as a colour, so they stand out without relying on colour.
      ctx.lineJoin = 'round';
      for (const f of marked) {
        ctx.beginPath(); path(f);
        ctx.strokeStyle = '#0b3d5e';
        ctx.lineWidth = (focus === f.properties.iso ? 2.6 : 1.4) * dpr;
        ctx.stroke();
      }
      ctx.lineJoin = 'miter';
      ctx.beginPath(); path({ type: 'Sphere' }); ctx.strokeStyle = 'rgba(11, 75, 102, .18)'; ctx.lineWidth = dpr; ctx.stroke();

      // live campaigns: a dot with a ring that keeps growing out
      const centre: [number, number] = [-st.rot[0], -st.rot[1]];
      const t = (now / 1000) % 2;
      for (const ct of pr.countries) {
        if (!pr.info.get(ct.code)?.live) continue;
        if (geoDistance([ct.lng, ct.lat], centre) > Math.PI / 2 - .08) continue;
        const [x, y] = proj([ct.lng, ct.lat])!;
        const grow = reduce || !pr.playing ? 0.5 : t / 2;
        ctx.beginPath(); ctx.arc(x, y, (5 + grow * 14) * dpr, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(0, 112, 60, ${0.7 * (1 - grow)})`; ctx.lineWidth = 1.6 * dpr; ctx.stroke();
        ctx.beginPath(); ctx.arc(x, y, 4.2 * dpr, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.strokeStyle = '#00703c'; ctx.lineWidth = 2 * dpr; ctx.stroke();
      }

      // keep the label on the country
      const tipEl = tipRef.current;
      const fc = focus ? pr.countries.find((c) => c.code === focus) : null;
      if (tipEl && fc) {
        const p = proj([fc.lng, fc.lat]);
        const seen = geoDistance([fc.lng, fc.lat], centre) < Math.PI / 2;
        if (p && seen) { tipEl.style.left = `${p[0] / dpr}px`; tipEl.style.top = `${p[1] / dpr}px`; tipEl.style.opacity = '1'; }
        else tipEl.style.opacity = '0';
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    const toLonLat = (e: PointerEvent) => {
      const b = cv.getBoundingClientRect();
      const r = (size / 2 - 6);
      const proj = geoOrthographic().scale(r).translate([size / 2, size / 2]).rotate(state.current.rot).clipAngle(90);
      return proj.invert?.([e.clientX - b.left, e.clientY - b.top]) ?? null;
    };
    const hit = (e: PointerEvent) => {
      const ll = toLonLat(e);
      if (!ll || Number.isNaN(ll[0])) return null;
      const f = world.find((w) => props.current.info.has(w.properties.iso) && geoContains(w, ll));
      return f ? f.properties.iso : null;
    };
    const down = (e: PointerEvent) => { state.current.vel = [0, 0]; state.current.aim = null; state.current.drag = { x: e.clientX, y: e.clientY, rot: [...state.current.rot] as [number, number], moved: false, lx: e.clientX, ly: e.clientY, lt: performance.now() }; cv.setPointerCapture(e.pointerId); };
    const move = (e: PointerEvent) => {
      const d = state.current.drag;
      if (d) {
        const dx = e.clientX - d.x, dy = e.clientY - d.y;
        if (Math.abs(dx) + Math.abs(dy) > 3) d.moved = true;
        if (d.moved) {
          state.current.target = null;
          state.current.rot = [d.rot[0] + dx * .4, Math.max(-60, Math.min(60, d.rot[1] - dy * .4))];
          const now = performance.now(), gap = Math.max(1, now - d.lt) / 1000;
          state.current.vel = [((e.clientX - d.lx) * .4) / gap, (-(e.clientY - d.ly) * .4) / gap];
          d.lx = e.clientX; d.ly = e.clientY; d.lt = now;
        }
        return;
      }
      const code = hit(e);
      cv.style.cursor = code ? 'pointer' : 'grab';
      if (code !== props.current.hover) props.current.onHover(code);
    };
    const up = (e: PointerEvent) => {
      const d = state.current.drag;
      state.current.drag = null;
      if (!d) return;
      if (d.moved) {
        if (performance.now() - d.lt > 80) state.current.vel = [0, 0]; // let go without a flick: no spin
        const v = state.current.vel, cap = 400;
        state.current.vel = [Math.max(-cap, Math.min(cap, v[0])), Math.max(-cap, Math.min(cap, v[1]))];
        return;
      }
      // Hovering turns the hovered country to the front, so it may have slid out from under the pointer: use it anyway.
      const code = hit(e) ?? props.current.hover;
      if (code) { onPickRef.current(code); return; }
      const ll = toLonLat(e);
      if (ll && !Number.isNaN(ll[0])) state.current.aim = [-ll[0], -Math.max(-40, Math.min(40, ll[1]))];
    };
    const leave = () => props.current.onHover(null);
    // Two-finger swipes on a trackpad turn the globe: sideways spins it, up and down tilts it.
    // A mouse wheel (big fixed steps, no sideways part) still scrolls the page, and pinch-zoom is left alone.
    const wheel = (e: WheelEvent) => {
      if (e.ctrlKey) return;
      const mouseWheel = e.deltaMode !== 0 || (e.deltaX === 0 && Math.abs(e.deltaY) >= 100 && Number.isInteger(e.deltaY));
      if (mouseWheel) return;
      e.preventDefault();
      const s = state.current;
      s.target = null; s.aim = null; s.vel = [0, 0];
      s.rot = [s.rot[0] - e.deltaX * .3, Math.max(-60, Math.min(60, s.rot[1] + e.deltaY * .3))];
      s.hold = performance.now() + 2500; // pause the slow turn for a moment after a swipe
    };
    cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up);
    cv.addEventListener('pointerleave', leave);
    cv.addEventListener('wheel', wheel, { passive: false });
    return () => {
      cancelAnimationFrame(raf); ro.disconnect();
      cv.removeEventListener('pointerdown', down); cv.removeEventListener('pointermove', move); cv.removeEventListener('pointerup', up);
      cv.removeEventListener('pointerleave', leave);
      cv.removeEventListener('wheel', wheel);
    };
  }, [world, reduce]);

  const focus = hover ?? picked;

  return (
    <div className="hcal-globe">
      <canvas ref={canvas} className="hcal-globe-cv" aria-hidden />
      {focus && <div ref={tipRef} className="hcal-map-tip" aria-hidden>{tip(focus)}</div>}
      {!world && <p className="hcal-globe-load">Loading the globe…</p>}
      <button type="button" className="hcal-globe-play" onClick={() => setPlaying(!playing)} aria-pressed={!playing}
        aria-label={playing ? 'Pause the turning globe' : 'Turn the globe'}>
        <Ico name={playing ? 'pause' : 'play'} size={16} />
      </button>
      <span className="hcal-globe-live" aria-hidden><i />Live</span>
    </div>
  );
}
