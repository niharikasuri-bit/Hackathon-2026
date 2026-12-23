import type { RefObject } from 'react';
import { Button, Dropdown } from '@egovernments/digit-ui-components';
import { Icon } from '../components/Icon';
import { Backdrop } from './Backdrop';
import { LANGUAGES, type Answers } from './steps';
import { LOGO } from '../logo';
import { DEVICE, Figure, GREY, GREY_2, INK } from './Figure';

const HELLO: Record<string, string> = { en: 'Hello', fr: 'Bonjour', pt: 'Olá', sw: 'Habari' };

/** A person greeted in each language; the chosen one is highlighted. */
function LanguageArt({ chosen }: { chosen: string }) {
  const spots = [
    { code: 'en', x: 60, y: 70 },
    { code: 'fr', x: 196, y: 58 },
    { code: 'pt', x: 46, y: 168 },
    { code: 'sw', x: 210, y: 160 },
  ];
  return (
    <svg viewBox="0 0 360 360" className="qz-art" aria-hidden="true" fontFamily="Roboto, sans-serif">
      <circle cx={180} cy={190} r={150} fill={GREY_2} />
      {spots.map((s) => {
        const on = s.code === chosen;
        return (
          <g key={s.code} transform={`translate(${s.x} ${s.y})`} className="qz-svc">
            <path d="M0 8a8 8 0 0 1 8-8h88a8 8 0 0 1 8 8v32a8 8 0 0 1-8 8H30l-12 12v-12H8a8 8 0 0 1-8-8z"
              fill={on ? '#C84C0E' : '#FFFFFF'} stroke={on ? '#C84C0E' : DEVICE} strokeWidth={on ? 2.4 : 1.8} />
            <text x={52} y={30} textAnchor="middle" fontSize={15} fontWeight={700} fill={on ? '#FFFFFF' : '#0B4B66'}>
              {HELLO[s.code]}
            </text>
          </g>
        );
      })}
      <g transform="translate(180 330) scale(1.75)">
        <Figure shirt="#0B4B66" skin="#8D5524" hair={INK} pose="point" />
      </g>
      <path d="M24 330.5 H346" stroke={GREY} strokeWidth={2} strokeLinecap="round" />
    </svg>
  );
}

/**
 * Which language they're most comfortable with, from a DIGIT dropdown.
 * On its own: a single narrow card. As the first step of a wizard: the split
 * card, with the stepper and an illustration on the left.
 */

const ENGLISH_NAME: Record<string, string> = { en: 'English', fr: 'French', pt: 'Portuguese', sw: 'Swahili' };
/** Dropdown options: the language's own name, then its English name. */
const OPTIONS = LANGUAGES.map((l) => ({
  code: l.value,
  name: ENGLISH_NAME[l.value] === l.label ? l.label : `${l.label} (${ENGLISH_NAME[l.value]})`,
}));

export function Language({
  a,
  headingRef,
  update,
  onBack,
  onNext,
  step,
}: {
  /** When language is the first step of a wizard: where it sits. */
  step?: { n: number; total: number };
  a: Answers;
  headingRef: RefObject<HTMLHeadingElement | null>;
  update: (p: Partial<Answers>) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const chosen = a.language || 'en';
  return (
    <div className="sf su qz">
      <Backdrop />
      <header className="su-top">
        <img className="sf-logo" src={LOGO} alt="DIGIT" width={528} height={124} />
      </header>
      <main className={step ? 'qz-main' : 'qz-main is-centred'}>
        <div className={step ? 'qz-card' : 'qz-card is-single'}>
          {step && (
            <div className="qz-panel">
              <LanguageArt chosen={chosen} />
            </div>
          )}
          <div className="qz-form">
            <div className="qz-top">
              <div className="qz-head">
                <button type="button" className="sf-back" onClick={onBack}>
                  <Icon name="ArrowBack" size={18} />
                  Back
                </button>
                {step && (
                  <span className="qz-count">
                    Step {step.n} of {step.total}
                  </span>
                )}
              </div>
              {step && (
                <div className="qz-bar" aria-hidden="true">
                  {Array.from({ length: step.total }, (_, i) => (
                    <span key={i} className={i < step.n ? 'is-on' : undefined} />
                  ))}
                </div>
              )}
            </div>
            <h1 ref={headingRef} tabIndex={-1}>
              Select your language
            </h1>
            <p className="qz-lead">Choose the language you’re comfortable with, and we’ll use it with you from now on.</p>
            <form
              className="qz-fields"
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                onNext();
              }}
            >
              {/* DIGIT dropdown; each language named in its own language, with English after */}
              <div className="su-field qz-field lg-field">
                <label id="lg-label">Language</label>
                <div aria-labelledby="lg-label">
                  <Dropdown
                    option={OPTIONS}
                    optionKey="name"
                    selected={OPTIONS.find((o) => o.code === chosen)}
                    select={(o: { code: string }) => update({ language: o.code })}
                    isSearchable={false}
                    ariaLabel="Language"
                    t={(x: string) => x}
                  />
                </div>
              </div>
              <div className="qz-actions">
                <Button variation="primary" label="Continue" submit onClick={() => {}} />
              </div>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
