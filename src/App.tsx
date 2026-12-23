import { useEffect, useRef, useState } from 'react';
import { SetupFlow } from './setup/SetupFlow';
import { ErrorToastHost } from './ui/ErrorToast';
import { ViewMode } from './view/ViewMode';
import { Planner } from './view/Planner';
import { MyCampaigns } from './view/MyCampaigns';
import { AppShell, CalHome } from './view/AppShell';
import { Connect } from './setup/Connect';
import { syncMine } from './view/data';

/**
 * Two entry points:
 *  - #/view: the view-only calendar on DIGIT components (map + planner; #/view/country/XXX per country)
 *  - #/view-old: the earlier calendar (Day/Week/Month/Year/Timeline + globe)
 *  - anything else: the start flow (welcome, sign up or log in, language, the
 *    questions), which stops on "Your account is created"
 */
const route = () => {
  const h = window.location.hash;
  if (h.startsWith('#/view-old')) return 'old';
  if (h.startsWith('#/view')) return 'view';
  if (h.startsWith('#/login')) return 'login';
  if (h.startsWith('#/add')) return 'add';
  if (h.startsWith('#/my')) return 'my';
  if (h.startsWith('#/home')) return 'home';
  return 'start';
};

function AddPage() {
  const h = useRef<HTMLHeadingElement>(null);
  return <Connect headingRef={h} onBack={() => { window.location.hash = '#/home'; }} />;
}

export default function App() {
  const [view, setView] = useState(route);
  useEffect(() => {
    const on = () => {
      syncMine();
      setView(route());
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  if (view === 'old') return <ViewMode />;
  if (view === 'view') return <Planner />;

  // Signed in: the console shell with the side nav
  if (view === 'home') return <AppShell page="home"><CalHome /></AppShell>;
  if (view === 'my') return <AppShell page="my"><MyCampaigns /></AppShell>;
  if (view === 'add')
    return (
      <AppShell page="add">
        <AddPage />
        <ErrorToastHost />
      </AppShell>
    );
  if (view === 'login')
    return (
      <>
        <SetupFlow key="login" start="google" onDone={() => {}} />
        <ErrorToastHost />
      </>
    );

  return (
    <>
      <SetupFlow onDone={() => {}} />
      <ErrorToastHost />
    </>
  );
}
