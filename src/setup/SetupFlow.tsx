import { useEffect, useRef, useState } from 'react';
import type { ReactNode, RefObject } from 'react';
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
        step={{ n: 1, total: GROUPS.length + 1 }}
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
      before={1}
      headingRef={headingRef}
      update={update}
      onBack={() => (q === 0 ? setStage('language') : setQ(q - 1))}
      onNext={(patch) => {
        if (q < GROUPS.length - 1) setQ(q + 1);
        else {
          const done = patch ? { ...a, ...patch } : a;
          const my = loadMy();
          saveMy({ ...my, profile: { name: done.name, org: done.org, orgType: done.orgType, logo: done.logo, email: DEMO_ACCOUNT.email, language: done.language, uses: done.uses } });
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
  onBack,
  onPick,
}: {
  headingRef: RefObject<HTMLHeadingElement | null>;
  onBack: () => void;
  onPick: () => void;
}) {
  return (
    <AuthFrame back={onBack} foot="This is a prototype. Nothing is sent to Google.">
      <div className="gsi-head">
        <span className="gsi-mark" aria-hidden="true">
          <GoogleMark />
        </span>
        <h1 ref={headingRef} tabIndex={-1}>
          Sign in with Google
        </h1>
        <p className="gsi-sub">Choose an account to continue to DIGIT Campaign Calendar.</p>
      </div>
      <div className="gsi-account" aria-label={`Google account: ${DEMO_ACCOUNT.name}, ${DEMO_ACCOUNT.email}`} role="group">
        <span className="gsi-avatar" aria-hidden="true">
          {DEMO_ACCOUNT.name.charAt(0)}
        </span>
        <span className="gsi-who">
          <strong>{DEMO_ACCOUNT.name}</strong>
          <span>{DEMO_ACCOUNT.email}</span>
        </span>
      </div>
      <div className="sf-full gsi-cta">
        <Button variation="primary" label={`Continue as ${DEMO_ACCOUNT.name.split(' ')[0]}`} onClick={onPick} />
      </div>
    </AuthFrame>
  );
}

/** The frame shared by sign-up and log-in: brand light behind one card, with an optional Back above it. */
function AuthFrame({
  back,
  children,
  foot,
}: {
  back?: () => void;
  children: ReactNode;
  foot: ReactNode;
}) {
  return (
    <div className="sf su">
      <Backdrop />
      <header className="su-top">
        <img className="sf-logo" src={LOGO} alt="DIGIT" width={528} height={124} />
      </header>
      <main className="su-main">
        <div className="su-stack">
          {/* The Back row keeps its space on every screen, so the card never jumps. */}
          {back ? (
            <button type="button" className="su-back" onClick={back}>
              <Icon name="ArrowBack" size={20} />
              Back
            </button>
          ) : (
            <span className="su-back is-empty" aria-hidden="true" />
          )}
          <div className="su-card">
            <div className="su-inner">{children}</div>
            <p className="su-foot">{foot}</p>
          </div>
        </div>
      </main>
    </div>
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

