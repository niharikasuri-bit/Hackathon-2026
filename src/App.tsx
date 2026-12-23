import { useEffect, useRef, useState } from 'react';
import { loadMy } from './setup/myStore';
import { SetupFlow } from './setup/SetupFlow';
import { ErrorToastHost } from './ui/ErrorToast';
import { ViewMode } from './view/ViewMode';
import { Planner } from './view/Planner';
import { MyCampaigns, ProfilePage } from './view/MyCampaigns';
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
  if (h.startsWith('#/profile')) return 'profile';
  return 'start';
};

function AddPage() {
  const h = useRef<HTMLHeadingElement>(null);
  return <Connect headingRef={h} onBack={() => { window.location.hash = '#/home'; }} />;
}

export default function App() {
  const [view, setView] = useState(route);
  const last = useRef(view);
  useEffect(() => {
    // Signed in, Back from the console must not land on the public globe or the sign-in screens.
    // Links to the public calendar mark the way out first (see AppShell), so only Back is caught.
    const SHELL = ['home', 'my', 'add', 'profile'];
    const on = () => {
      syncMine();
      const next = route();
      const out = SHELL.includes(last.current) && !SHELL.includes(next);
      if (out && !sessionStorage.getItem('hcc-leave') && loadMy().profile.org.trim()) {
        window.location.replace(`#/${last.current}`);
        return;
      }
      sessionStorage.removeItem('hcc-leave');
      last.current = next;
      setView(next);
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  if (view === 'old') return <ViewMode />;
  if (view === 'view') return <Planner />;

  // Signed in: the console shell with the side nav
  if (view === 'home') return <AppShell page="home"><CalHome /></AppShell>;
  if (view === 'my') return <AppShell page="my"><MyCampaigns /></AppShell>;
  if (view === 'profile') return <AppShell page="profile"><ProfilePage /></AppShell>;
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
