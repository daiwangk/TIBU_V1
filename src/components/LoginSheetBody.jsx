import { useNavigate } from 'react-router-dom';
import Sheet from './ui/Sheet';
import { gateTitle, signupHref } from '../lib/gateTitle';
import { useLoginGateStore } from '../stores/loginGate';
import LoginForm from '../pages/auth/LoginForm';
import Button from './ui/Button';

export default function LoginSheetBody({ visible }) {
  const { cancel, close, pending } = useLoginGateStore();
  const navigate = useNavigate();

  function createAccount() {
    // close(), not cancel(): the pending action stays in localStorage and resumes after sign-up.
    close();
    navigate(signupHref(pending?.returnTo));
  }

  return (
    <Sheet open={visible} onClose={cancel} title={gateTitle(pending)}>
      {visible && (
        <div className="px-screen pb-6">
          <p className="font-body text-sm text-body">Browsing is free. Log in once and we&apos;ll pick up right where you left off.</p>

          <div className="mt-4">
            <LoginForm onSuccess={close} />
          </div>

          <div className="mt-5 flex items-center gap-3" aria-hidden="true">
            <span className="h-px flex-1 bg-border" />
            <span className="font-body text-xs text-muted">New to Tibu?</span>
            <span className="h-px flex-1 bg-border" />
          </div>
          <Button variant="secondary" size="lg" className="mt-4 w-full" onClick={createAccount}>
            Create an account
          </Button>
        </div>
      )}
    </Sheet>
  );
}
