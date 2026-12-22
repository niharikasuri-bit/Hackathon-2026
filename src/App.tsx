import { useEffect, useState } from 'react';
import { SetupFlow } from './setup/SetupFlow';
import { ErrorToastHost } from './ui/ErrorToast';
import { ViewMode } from './view/ViewMode';

/**
 * Two entry points:
 *  - #/view: the view-only calendar (no login)
 *  - anything else: the start flow (welcome, sign up or log in, language, the
 *    questions), which stops on "Your account is created"
 */
const route = () => (window.location.hash.startsWith('#/view') ? 'view' : 'start');

export default function App() {
  const [view, setView] = useState(route);
  useEffect(() => {
    const on = () => setView(route());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  if (view === 'view') return <ViewMode />;

  return (
    <>
      <SetupFlow onDone={() => {}} />
      <ErrorToastHost />
    </>
  );
}
