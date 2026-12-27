import { lazy, Suspense, useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuthStore } from '../../stores/auth';
import LocationPrompt from './LocationPrompt';

const Introduction = lazy(() => import('../welcome/Introduction'));
const direct = typeof window !== 'undefined' && !window.location.search && !window.location.hash && window.location.pathname === '/';

function FirstVisit() {
  const { key } = useLocation();
  const status = useAuthStore(s => s.status);
  const restored = useAuthStore(s => !s.sessionVersion);
  let eligible = direct && key === 'default' && restored;
  try {
    eligible = eligible && !localStorage.getItem('tibu.welcome.v1');
  } catch { eligible = false; }
  useLayoutEffect(() => {
    if (!eligible || status === 'authenticated') document.getElementById('root')?.classList.remove('intro');
  }, [eligible, status]);
  if (!eligible || status !== 'guest') return null;
  return <Suspense fallback={null}><Introduction /></Suspense>;
}

export default function HomePrompts() {
  return <><LocationPrompt /><FirstVisit /></>;
}
