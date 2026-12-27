import { lazy, Suspense } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuthStore } from '../../stores/auth';
import LocationPrompt from './LocationPrompt';

const Introduction = lazy(() => import('../welcome/Introduction'));
const direct = typeof window !== 'undefined' && !window.location.search && !window.location.hash && window.location.pathname === '/';

function FirstVisit() {
  const { key } = useLocation();
  const guest = useAuthStore(s => s.status === 'guest' && !s.sessionVersion);
  if (!direct || key !== 'default' || !guest) return null;
  try {
    if (localStorage.getItem('tibu.welcome.v1')) return null;
  } catch { return null; }
  return <Suspense fallback={null}><Introduction /></Suspense>;
}

export default function HomePrompts() {
  return <><LocationPrompt /><FirstVisit /></>;
}
