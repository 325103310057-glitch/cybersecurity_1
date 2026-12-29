import { useState } from 'react';
import { formatAuthError, useAuth } from '../contexts/AuthContext';

interface GoogleSignInButtonProps {
  onSuccess: (profile: import('../../shared/types').UserProfile) => void;
  onError: (msg: string) => void;
  label?: string;
}

export function GoogleSignInButton({
  onSuccess,
  onError,
  label = 'Continue with Google',
}: GoogleSignInButtonProps) {
  const { signInWithGoogle } = useAuth();
  const [busy, setBusy] = useState(false);

  const handleClick = async () => {
    setBusy(true);
    onError('');
    try {
      const profile = await signInWithGoogle();
      onSuccess(profile);
    } catch (err) {
      onError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={busy}
      className="w-full flex items-center justify-center gap-3 px-4 py-3 border border-[#F2EBDD]/20 bg-[#191817] hover:bg-[#292725] text-[#F2EBDD] text-sm font-medium transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
    >
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="#EA4335"
          d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12S6.8 21.5 12 21.5c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.6H12z"
        />
      </svg>
      <span>{busy ? 'Connecting to Google...' : label}</span>
    </button>
  );
}
