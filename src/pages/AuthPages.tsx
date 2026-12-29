import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { formatAuthError, useAuth } from '../contexts/AuthContext';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { HERO_MEDIA } from '../data/catalog';
import { SafeImage } from '../components/SafeImage';

function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-[calc(100vh-4rem)] grid grid-cols-1 lg:grid-cols-12">
      <div className="hidden lg:block lg:col-span-6 relative border-r hairline-border overflow-hidden">
        <SafeImage
          src={HERO_MEDIA.citadel}
          alt="OBSIDIAN architecture"
          className="absolute inset-0 w-full h-full object-cover opacity-60"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#101010] via-[#101010]/45 to-[#101010]/30"
          aria-hidden="true"
        />
        <div className="relative z-10 h-full flex flex-col justify-end p-14 space-y-4">
          <p className="text-xs tracking-[0.24em] text-[#C7A875]">
            The Digital Intelligence Experience
          </p>
          <h2 className="font-display text-4xl text-[#F2EBDD] max-w-md leading-tight">
            Authenticated progress across courses, labs, and server-graded assessments.
          </h2>
        </div>
      </div>

      <div className="lg:col-span-6 flex items-center justify-center p-6 sm:p-12 bg-[#101010]">
        <div className="w-full max-w-md space-y-7">
          <div className="space-y-2">
            <h1 className="font-display text-4xl text-[#F2EBDD]">{title}</h1>
            <p className="text-sm text-[#B8B0A3]">{subtitle}</p>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}

export function LoginPage() {
  const { signInWithEmail } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const profile = await signInWithEmail(email, password);
      navigate(
        profile.role === 'admin' || profile.role === 'super_admin'
          ? '/admin'
          : '/dashboard'
      );
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Sign In"
      subtitle="Access your OBSIDIAN curriculum, lab history, and examinations."
    >
      <div className="space-y-5">
        <GoogleSignInButton
          onSuccess={(profile) =>
            navigate(
              profile.role === 'admin' || profile.role === 'super_admin'
                ? '/admin'
                : '/dashboard'
            )
          }
          onError={(msg) => setError(msg)}
        />

        <div className="flex items-center gap-4 text-xs text-[#B8B0A3]">
          <span className="flex-1 h-px bg-[#F2EBDD]/10" />
          <span>or continue with email</span>
          <span className="flex-1 h-px bg-[#F2EBDD]/10" />
        </div>

        {error && (
          <div
            role="alert"
            className="p-3.5 border border-red-400/35 bg-red-950/30 text-xs text-red-200 leading-relaxed"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="login-email" className="block text-xs text-[#B8B0A3]">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@domain.com"
              className="w-full px-4 py-3 bg-[#191817] border hairline-border text-sm text-[#F2EBDD] focus:border-[#C7A875] outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="login-password" className="block text-xs text-[#B8B0A3]">
                Password
              </label>
              <Link
                to="/forgot-password"
                className="text-xs text-[#C7A875] hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full px-4 py-3 bg-[#191817] border hairline-border text-sm text-[#F2EBDD] focus:border-[#C7A875] outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 bg-[#C7A875] text-[#101010] text-sm font-semibold hover:bg-[#d7bc8e] transition-colors disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <p className="text-xs text-[#B8B0A3] text-center">
          New to OBSIDIAN?{' '}
          <Link to="/register" className="text-[#C7A875] hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}

export function RegisterPage() {
  const { registerWithEmail } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    if (!accepted) {
      setError('Please accept the authorized educational use terms to continue.');
      return;
    }
    setSubmitting(true);
    try {
      await registerWithEmail(fullName, email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Create Account"
      subtitle="Register with Google or email to synchronize your cybersecurity progress."
    >
      <div className="space-y-5">
        <GoogleSignInButton
          label="Sign up with Google"
          onSuccess={(profile) =>
            navigate(
              profile.role === 'admin' || profile.role === 'super_admin'
                ? '/admin'
                : '/dashboard'
            )
          }
          onError={(msg) => setError(msg)}
        />

        <div className="flex items-center gap-4 text-xs text-[#B8B0A3]">
          <span className="flex-1 h-px bg-[#F2EBDD]/10" />
          <span>or register with email</span>
          <span className="flex-1 h-px bg-[#F2EBDD]/10" />
        </div>

        {error && (
          <div
            role="alert"
            className="p-3.5 border border-red-400/35 bg-red-950/30 text-xs text-red-200 leading-relaxed"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="reg-name" className="block text-xs text-[#B8B0A3]">
              Full Name
            </label>
            <input
              id="reg-name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Elena Mercer"
              className="w-full px-4 py-3 bg-[#191817] border hairline-border text-sm text-[#F2EBDD] focus:border-[#C7A875] outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reg-email" className="block text-xs text-[#B8B0A3]">
              Email Address
            </label>
            <input
              id="reg-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@domain.com"
              className="w-full px-4 py-3 bg-[#191817] border hairline-border text-sm text-[#F2EBDD] focus:border-[#C7A875] outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="reg-pw" className="block text-xs text-[#B8B0A3]">
                Password
              </label>
              <input
                id="reg-pw"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 6 characters"
                className="w-full px-4 py-3 bg-[#191817] border hairline-border text-sm text-[#F2EBDD] focus:border-[#C7A875] outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="reg-cpw" className="block text-xs text-[#B8B0A3]">
                Confirm Password
              </label>
              <input
                id="reg-cpw"
                type="password"
                required
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="Repeat password"
                className="w-full px-4 py-3 bg-[#191817] border hairline-border text-sm text-[#F2EBDD] focus:border-[#C7A875] outline-none"
              />
            </div>
          </div>

          <label className="flex items-start gap-2.5 text-xs text-[#B8B0A3] cursor-pointer">
            <input
              type="checkbox"
              checked={accepted}
              onChange={(e) => setAccepted(e.target.checked)}
              className="mt-0.5 accent-[#C7A875]"
            />
            <span>
              I agree to practice cybersecurity techniques exclusively on owned systems or authorized educational environments.
            </span>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 bg-[#C7A875] text-[#101010] text-sm font-semibold hover:bg-[#d7bc8e] transition-colors disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="text-xs text-[#B8B0A3] text-center">
          Already registered?{' '}
          <Link to="/login" className="text-[#C7A875] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}

export function ForgotPasswordPage() {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await resetPassword(email);
      setSent(true);
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title="Reset Password"
      subtitle="Enter your registered email to receive a secure Firebase password reset link."
    >
      {sent ? (
        <div className="space-y-5">
          <div className="p-4 border hairline-gold bg-[#191817] text-sm text-[#F2EBDD] leading-relaxed">
            If an account exists for <span className="text-[#C7A875]">{email}</span>, a password reset link has been sent.
          </div>
          <Link
            to="/login"
            className="block text-center py-3 bg-[#C7A875] text-[#101010] text-sm font-semibold"
          >
            Return to Sign In
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3.5 border border-red-400/35 bg-red-950/30 text-xs text-red-200">
              {error}
            </div>
          )}
          <div className="space-y-1.5">
            <label htmlFor="reset-email" className="block text-xs text-[#B8B0A3]">
              Email Address
            </label>
            <input
              id="reset-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@domain.com"
              className="w-full px-4 py-3 bg-[#191817] border hairline-border text-sm text-[#F2EBDD] focus:border-[#C7A875] outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="w-full py-3 bg-[#C7A875] text-[#101010] text-sm font-semibold hover:bg-[#d7bc8e] transition-colors cursor-pointer"
          >
            {busy ? 'Sending Reset Link...' : 'Send Reset Link'}
          </button>
          <p className="text-xs text-center text-[#B8B0A3]">
            <Link to="/login" className="text-[#C7A875] hover:underline">
              Back to Sign In
            </Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}
