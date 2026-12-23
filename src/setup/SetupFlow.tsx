import { useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { Button } from '@egovernments/digit-ui-components';
import { Icon } from '../components/Icon';
import { DEMO_ACCOUNT, EMPTY_ANSWERS, type Answers } from './steps';
import { Backdrop } from './Backdrop';
import { GROUPS, Questions } from './Questions';
import { Language } from './Language';
import { loadMy, saveMy } from './myStore';
import '../styles/setup.css';
import { LOGO } from '../logo';

type Stage = 'google' | 'language' | 'questions';

/**
 * Joining DIGIT Campaign Calendar: sign in with Google, choose a language,
 * answer a few questions about the organisation, then add the first campaign.
 * The same account signing in again goes straight to Home.
 */
export function SetupFlow() {
  const [stage, setStage] = useState<Stage>('google');
  const [q, setQ] = useState(0);
  const [a, setA] = useState<Answers>(EMPTY_ANSWERS);
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Each new screen announces itself by moving focus to its heading.
  useEffect(() => {
    headingRef.current?.focus();
  }, [stage, q]);

  const update = (patch: Partial<Answers>) => setA((prev) => ({ ...prev, ...patch }));

  if (stage === 'language')
    return (
      <Language
        a={a}
        headingRef={headingRef}
        update={update}
        onBack={() => setStage('google')}
        step={{ n: 2, total: GROUPS.length + 2 }}
        onNext={() => {
          setQ(0);
          setStage('questions');
        }}
      />
    );

  if (stage === 'google')
    return (
      <GoogleChooser
        headingRef={headingRef}
        step={{ n: 1, total: GROUPS.length + 2 }}
        onBack={() => {
          window.location.hash = '#/view';
        }}
        onPick={() => {
          // Same account as before: no setup questions again, straight to Home.
          const p = loadMy().profile;
          if (p.email === DEMO_ACCOUNT.email || (!p.email && p.org.trim())) {
            window.location.replace('#/home');
            return;
          }
          update({ via: 'google', email: DEMO_ACCOUNT.email, name: DEMO_ACCOUNT.name });
          setStage('language');
        }}
      />
    );

  return (
    <Questions
      a={a}
      q={q}
      before={2}
      headingRef={headingRef}
      update={update}
      onBack={() => (q === 0 ? setStage('language') : setQ(q - 1))}
      onNext={(patch) => {
        if (q < GROUPS.length - 1) setQ(q + 1);
        else {
          const done = patch ? { ...a, ...patch } : a;
          const my = loadMy();
          saveMy({ ...my, profile: { name: done.name, org: done.org, orgType: done.orgType, logo: done.logo, email: DEMO_ACCOUNT.email, language: done.language, country: done.countries[0] ?? done.country, countries: done.countries } });
          window.location.replace('#/add');
        }
      }}
    />
  );
}

/* ---------------------------------------------------------------- */

/**
 * Signing in with Google, as a stand-in: the account Google would hand back,
 * to pick with one click. No password is asked here.
 */
function GoogleChooser({
  headingRef,
  step,
  onBack,
  onPick,
}: {
  headingRef: RefObject<HTMLHeadingElement | null>;
  step: { n: number; total: number };
  onBack: () => void;
  onPick: () => void;
}) {
  // Step 1 of the onboarding wizard: the same split card, stepper and bars as the steps after it.
  return (
    <div className="sf su qz">
      <Backdrop />
      <header className="su-top">
        <img className="sf-logo" src={LOGO} alt="DIGIT" width={528} height={124} />
      </header>
      <main className="qz-main">
        <div className="qz-card">
          <div className="qz-panel">
            <GoogleArt />
          </div>
          <div className="qz-form">
            <div className="qz-top">
              <div className="qz-head">
                <button type="button" className="sf-back" onClick={onBack}>
                  <Icon name="ArrowBack" size={18} />
                  Back
                </button>
                <span className="qz-count">
                  Step {step.n} of {step.total}
                </span>
              </div>
              <div className="qz-bar" aria-hidden="true">
                {Array.from({ length: step.total }, (_, i) => (
                  <span key={i} className={i < step.n ? 'is-on' : undefined} />
                ))}
              </div>
            </div>
            <h1 ref={headingRef} tabIndex={-1}>
              Sign up with Google
            </h1>
            <p className="qz-lead">Choose an account to continue to DIGIT Campaign Calendar.</p>
            <div className="gsi-account" aria-label={`Google account: ${DEMO_ACCOUNT.name}, ${DEMO_ACCOUNT.email}`} role="group">
              <span className="gsi-avatar" aria-hidden="true">
                {DEMO_ACCOUNT.name.charAt(0)}
              </span>
              <span className="gsi-who">
                <strong>{DEMO_ACCOUNT.name}</strong>
                <span>{DEMO_ACCOUNT.email}</span>
              </span>
              <span className="gsi-mark is-small" aria-hidden="true">
                <GoogleMark />
              </span>
            </div>
            <p className="gsi-note">This is a prototype. Nothing is sent to Google.</p>
            <div className="qz-actions">
              <Button variation="primary" label={`Continue as ${DEMO_ACCOUNT.name.split(' ')[0]}`} onClick={onPick} />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

/** A Google account card with a tick: signing up with the account you already have. */
function GoogleArt() {
  return (
    <svg viewBox="0 0 360 360" className="qz-art" aria-hidden="true" fontFamily="Roboto, sans-serif">
      <circle cx={180} cy={190} r={150} fill="#F3F3F3" />
      <rect x={60} y={120} width={240} height={120} rx={12} fill="#FFFFFF" stroke="#C9CDD1" strokeWidth={2} />
      <circle cx={112} cy={180} r={30} fill="#0B4B66" />
      <text x={112} y={190} textAnchor="middle" fontSize={28} fontWeight={700} fill="#FFFFFF">{DEMO_ACCOUNT.name.charAt(0)}</text>
      <rect x={156} y={164} width={110} height={12} rx={6} fill="#363636" opacity={0.8} />
      <rect x={156} y={186} width={84} height={10} rx={5} fill="#C9CDD1" />
      <g transform="translate(250 96)">
        <circle cx={24} cy={24} r={26} fill="#FFFFFF" stroke="#C9CDD1" strokeWidth={2} />
        <g transform="translate(10 10) scale(0.58)">
          <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.6 13.2l7.8 6.1C12.3 13.6 17.7 9.5 24 9.5z" />
          <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.5 5.8c4.4-4 6.8-10 6.8-17.2z" />
          <path fill="#FBBC05" d="M10.4 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.8-6.1C.9 16.5 0 20.1 0 24s.9 7.5 2.6 10.8l7.8-6.1z" />
          <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.7-4.1-13.6-9.8l-7.8 6.1C6.6 42.6 14.6 48 24 48z" />
        </g>
      </g>
      <g transform="translate(232 222)">
        <circle cx={22} cy={22} r={22} fill="#C84C0E" />
        <path d="M12 22l7 7 14-14" fill="none" stroke="#FFFFFF" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <path d="M24 330.5 H346" stroke="#C9CDD1" strokeWidth={2} strokeLinecap="round" />
    </svg>
  );
}

function GoogleMark() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <path
        fill="#EA4335"
        d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.6 13.2l7.8 6.1C12.3 13.6 17.7 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.5 5.8c4.4-4 6.8-10 6.8-17.2z"
      />
      <path
        fill="#FBBC05"
        d="M10.4 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.8-6.1C.9 16.5 0 20.1 0 24s.9 7.5 2.6 10.8l7.8-6.1z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.7-4.1-13.6-9.8l-7.8 6.1C6.6 42.6 14.6 48 24 48z"
      />
    </svg>
  );
}

