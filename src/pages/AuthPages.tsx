import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { motion } from 'framer-motion';
import { formatAuthError, useAuth } from '../contexts/AuthContext';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { HERO_MEDIA } from '../data/catalog';
import { SafeImage } from '../components/SafeImage';
import { DraqenorLogo } from '../components/DraqenorLogo';
import { DRAQENOR_BRAND } from '../data/brand';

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
    <div className="relative min-h-[calc(100vh-4rem)] flex items-center justify-center p-6 sm:p-12 overflow-hidden bg-[#080C12]">
      {/* Monumental dark reflective graphite corridor environment */}
      <SafeImage
        src={HERO_MEDIA.corridor}
        alt="Symmetrical dark titanium and graphite architectural corridor"
        className="absolute inset-0 w-full h-full object-cover opacity-55"
      />
      <div
        className="absolute inset-0 bg-gradient-to-t from-[#080C12] via-[#080C12]/65 to-[#080C12]/55"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 glacial-sheen"
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 border border-[#2A3946] surface-glass-dark overflow-hidden">
        <div className="hidden lg:flex lg:col-span-5 flex-col justify-between p-12 border-r border-[#2A3946] bg-[#080C12]/45">
          <DraqenorLogo variant="horizontal" theme="dark" showDescriptor size="md" animated />
          <div className="space-y-4">
            <h2 className="font-display text-3xl font-medium text-[#F2F6F9] leading-tight">
              Intelligence is the first line of defence.
            </h2>
            <p className="text-xs text-[#A9B8C5] leading-relaxed">
              {DRAQENOR_BRAND.supportingStatements[0]} Authenticated access across Academy courses, Intelligence briefings, Operational labs, and server-graded assessments.
            </p>
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-7 p-8 sm:p-12 bg-[#121B25]/85"
        >
          <div className="w-full max-w-md mx-auto space-y-7">
            <div className="space-y-2">
              <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#F2F6F9]">
                {title}
              </h1>
              <p className="text-sm text-[#A9B8C5]">{subtitle}</p>
            </div>
            {children}
          </div>
        </motion.div>
      </div>
    </div>
  );
}

export function LoginPage() {
  const { signInWithEmail } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const profile = await signInWithEmail(email, password);
      navigate(profile.role === 'super_admin' ? '/admin' : '/dashboard');
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Sign In"
      subtitle="Access your DRAQENOR curriculum, lab operations, and examinations."
    >
      <div className="space-y-5">
        <GoogleSignInButton
          onSuccess={(profile) =>
            navigate(profile.role === 'super_admin' ? '/admin' : '/dashboard')
          }
          onError={(msg) => setError(msg)}
        />

        <div className="flex items-center gap-4 text-xs text-[#A9B8C5]">
          <span className="flex-1 h-px bg-[#2A3946]" />
          <span>or continue with email</span>
          <span className="flex-1 h-px bg-[#2A3946]" />
        </div>

        {error && (
          <div
            role="alert"
            className="p-3.5 border border-[#D97979]/45 bg-[#D97979]/10 text-xs text-[#F2F6F9] leading-relaxed"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="login-email" className="block text-xs text-[#A9B8C5]">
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
              className="w-full px-4 py-3 bg-[#080C12] border border-[#2A3946] text-sm text-[#F2F6F9] focus:border-[#8BC7D8] outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="login-password" className="block text-xs text-[#A9B8C5]">
                Password
              </label>
              <Link
                to="/forgot-password"
                className="text-xs text-[#8BC7D8] hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full pl-4 pr-11 py-3 bg-[#080C12] border border-[#2A3946] text-sm text-[#F2F6F9] focus:border-[#8BC7D8] outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A9B8C5] hover:text-[#F2F6F9] cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 bg-[#8BC7D8] text-[#080C12] text-sm font-semibold hover:bg-[#A6D7E5] transition-colors disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <p className="text-xs text-[#A9B8C5] text-center">
          New to DRAQENOR?{' '}
          <Link to="/register" className="text-[#8BC7D8] hover:underline">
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
  const [showPassword, setShowPassword] = useState(false);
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
            navigate(profile.role === 'super_admin' ? '/admin' : '/dashboard')
          }
          onError={(msg) => setError(msg)}
        />

        <div className="flex items-center gap-4 text-xs text-[#A9B8C5]">
          <span className="flex-1 h-px bg-[#2A3946]" />
          <span>or register with email</span>
          <span className="flex-1 h-px bg-[#2A3946]" />
        </div>

        {error && (
          <div
            role="alert"
            className="p-3.5 border border-[#D97979]/45 bg-[#D97979]/10 text-xs text-[#F2F6F9] leading-relaxed"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="reg-name" className="block text-xs text-[#A9B8C5]">
              Full Name
            </label>
            <input
              id="reg-name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Elena Mercer"
              className="w-full px-4 py-3 bg-[#080C12] border border-[#2A3946] text-sm text-[#F2F6F9] focus:border-[#8BC7D8] outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reg-email" className="block text-xs text-[#A9B8C5]">
              Email Address
            </label>
            <input
              id="reg-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@domain.com"
              className="w-full px-4 py-3 bg-[#080C12] border border-[#2A3946] text-sm text-[#F2F6F9] focus:border-[#8BC7D8] outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="reg-pw" className="block text-xs text-[#A9B8C5]">
                Password
              </label>
              <div className="relative">
                <input
                  id="reg-pw"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="w-full pl-4 pr-10 py-3 bg-[#080C12] border border-[#2A3946] text-sm text-[#F2F6F9] focus:border-[#8BC7D8] outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A9B8C5] hover:text-[#F2F6F9] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="reg-cpw" className="block text-xs text-[#A9B8C5]">
                Confirm Password
              </label>
              <input
                id="reg-cpw"
                type={showPassword ? 'text' : 'password'}
                required
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="Repeat password"
                className="w-full px-4 py-3 bg-[#080C12] border border-[#2A3946] text-sm text-[#F2F6F9] focus:border-[#8BC7D8] outline-none"
              />
            </div>
          </div>

          <label className="flex items-start gap-2.5 text-xs text-[#A9B8C5] cursor-pointer">
            <input
              type="checkbox"
              checked={accepted}
              onChange={(e) => setAccepted(e.target.checked)}
              className="mt-0.5 accent-[#8BC7D8]"
            />
            <span>
              I agree to practice cybersecurity techniques exclusively on owned systems or authorized educational environments.
            </span>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 bg-[#8BC7D8] text-[#080C12] text-sm font-semibold hover:bg-[#A6D7E5] transition-colors disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="text-xs text-[#A9B8C5] text-center">
          Already registered?{' '}
          <Link to="/login" className="text-[#8BC7D8] hover:underline">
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
          <div className="p-4 border border-[#64B99A]/45 bg-[#64B99A]/10 text-sm text-[#F2F6F9] leading-relaxed">
            If an account exists for <span className="text-[#8BC7D8]">{email}</span>, a password reset link has been sent.
          </div>
          <Link
            to="/login"
            className="block text-center py-3 bg-[#8BC7D8] text-[#080C12] text-sm font-semibold"
          >
            Return to Sign In
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3.5 border border-[#D97979]/45 bg-[#D97979]/10 text-xs text-[#F2F6F9]">
              {error}
            </div>
          )}
          <div className="space-y-1.5">
            <label htmlFor="reset-email" className="block text-xs text-[#A9B8C5]">
              Email Address
            </label>
            <input
              id="reset-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@domain.com"
              className="w-full px-4 py-3 bg-[#080C12] border border-[#2A3946] text-sm text-[#F2F6F9] focus:border-[#8BC7D8] outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="w-full py-3 bg-[#8BC7D8] text-[#080C12] text-sm font-semibold hover:bg-[#A6D7E5] transition-colors cursor-pointer"
          >
            {busy ? 'Sending Reset Link...' : 'Send Reset Link'}
          </button>
          <p className="text-xs text-center text-[#A9B8C5]">
            <Link to="/login" className="text-[#8BC7D8] hover:underline">
              Back to Sign In
            </Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}
