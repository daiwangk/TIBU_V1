import { useId, useState } from 'react';
import { CircleCheck, KeyRound, Unlink } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Button from '../../components/ui/Button';
import Spinner from '../../components/ui/Spinner';
import { useUpdatePassword } from '../../queries/auth';
import { useAuthStore } from '../../stores/auth';
import AuthLayout from './AuthLayout';
import FormAlert from './FormAlert';
import PasswordField from './PasswordField';
import { authErrorMessage, linkErrorMessage } from './authHelpers';
import { resetPasswordSchema } from './schemas';

/**
 * /reset-password — the e-mail link signs the user in (supabase-js reads the URL), then they choose a
 * new password. No session after loading, or an error on the link → ask for a new link.
 */
export default function ResetPasswordPage() {
  const id = useId();
  const status = useAuthStore((s) => s.status);
  const update = useUpdatePassword();
  const [failure, setFailure] = useState(null);
  const [complete, setComplete] = useState(false);
  const [linkError] = useState(() => linkErrorMessage(window.location.hash, window.location.search));
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(resetPasswordSchema), defaultValues: { password: '', confirmPassword: '' } });

  async function onValid({ password }) {
    setFailure(null);
    try {
      await update.mutateAsync(password);
      setComplete(true);
    } catch (err) {
      setFailure(err);
    }
  }

  if (status === 'loading' && !linkError) {
    return (
      <main className="flex min-h-svh items-center justify-center bg-bg" aria-busy="true">
        <h1 className="sr-only">Loading password reset</h1>
        <Spinner size={32} />
      </main>
    );
  }

  if (linkError || status !== 'authenticated') {
    return (
      <AuthLayout
        icon={<Unlink size={26} aria-hidden="true" />}
        title="Link not valid"
        focusTitle
        text={`${linkError ?? 'This link is invalid or has expired.'} Ask for a new one below.`}
      >
        <Button to="/forgot-password" size="lg" className="w-full">
          Send a new link
        </Button>
      </AuthLayout>
    );
  }

  if (complete) {
    return (
      <AuthLayout icon={<CircleCheck size={26} aria-hidden="true" />} title="Password updated" focusTitle>
        <Button to="/" replace size="lg" className="w-full">Continue to Home</Button>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout icon={<KeyRound size={26} aria-hidden="true" />} title="Choose a new password" focusTitle>
      <form onSubmit={handleSubmit(onValid)} noValidate className="flex flex-col gap-4">
        {failure && <FormAlert>{authErrorMessage(failure)}</FormAlert>}
        <PasswordField
          id={`${id}-password`}
          label="New password"
          autoComplete="new-password"
          enterKeyHint="next"
          hint="At least 8 characters, including a number."
          error={errors.password?.message}
          {...register('password')}
        />
        <PasswordField
          id={`${id}-confirm`}
          label="Confirm new password"
          autoComplete="new-password"
          enterKeyHint="go"
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />
        <Button type="submit" size="lg" className="w-full" loading={update.isPending}>
          {update.isPending ? 'Saving…' : 'Save password'}
        </Button>
      </form>
    </AuthLayout>
  );
}
