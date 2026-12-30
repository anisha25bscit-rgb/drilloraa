import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  HeartHandshake,
  Home,
  Info,
  Lock,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  UserRound,
} from 'lucide-react';
import { Brand, LogoMark } from '../components/Brand';
import { AuthHeroIllustration } from '../components/illustrations/Illustrations';
import { Spinner } from '../components/ui/Primitives';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../lib/api';
import { cn } from '../lib/format';

const DEMO_ACCOUNTS = {
  admin: { email: 'admin@drillora.app', password: 'Drillora@2026', label: 'Admin demo', name: 'Aarav Menon' },
  citizen: { email: 'citizen@drillora.app', password: 'Drillora@2026', label: 'Citizen demo', name: 'Rohan Iyer' },
} as const;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function passwordScore(password: string): number {
  let score = 0;
  if (password.length >= 6) score += 1;
  if (password.length >= 10) score += 1;
  if (/[A-Z]/.test(password) && /\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  return score;
}

const STRENGTH_LABELS = ['Too short', 'Weak', 'Fair', 'Good', 'Strong'];
const STRENGTH_COLORS = ['bg-slate-200', 'bg-rose-400', 'bg-amber-400', 'bg-ocean-400', 'bg-aqua-500'];

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const isLogin = mode === 'login';
  const navigate = useNavigate();
  const { login, register } = useAuth();
  const { toast } = useToast();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [role, setRole] = useState<'citizen' | 'volunteer'>('citizen');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [remember, setRemember] = useState(true);

  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState<'admin' | 'citizen' | null>(null);

  const score = password ? passwordScore(password) : 0;

  useEffect(() => {
    setError(null);
    setNotice(null);
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
  }, [mode]);

  useEffect(() => {
    if (!notice && !error) return;
    // Keep messages from lingering when the user edits the form.
  }, [notice, error]);

  const clearMessages = () => {
    setError(null);
    setNotice(null);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    clearMessages();

    if (!EMAIL_PATTERN.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    if (isLogin) {
      if (!password) {
        setError('Please enter your password.');
        return;
      }
      setLoading(true);
      try {
        const user = await login({ email: email.trim(), password, remember });
        toast(`Welcome back, ${user.name.split(' ')[0]}!`);
        navigate('/app/dashboard', { replace: true });
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
      return;
    }

    if (fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match. Please re-enter them.');
      return;
    }
    if (!acceptedTerms) {
      setError('Please accept the community code and privacy note to continue.');
      return;
    }

    setLoading(true);
    try {
      const user = await register({
        name: fullName.trim(),
        email: email.trim(),
        password,
        role,
        phone: phone.trim(),
        location: location.trim(),
      });
      toast(`Welcome to Drillora, ${user.name.split(' ')[0]}! Your readiness checklist is ready.`);
      navigate('/app/dashboard', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = async (kind: 'admin' | 'citizen') => {
    clearMessages();
    setDemoLoading(kind);
    const account = DEMO_ACCOUNTS[kind];
    try {
      const user = await login({ email: account.email, password: account.password, remember: true });
      toast(`Signed in as ${user.name} · ${kind === 'admin' ? 'Emergency Admin' : 'Community Member'}`);
      navigate('/app/dashboard', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setDemoLoading(null);
    }
  };

  const busy = loading || demoLoading !== null;

  return (
    <div className="min-h-screen bg-cloud lg:grid lg:grid-cols-[minmax(0,46%)_minmax(0,54%)]">
      {/* Story panel */}
      <section className="relative hidden h-screen overflow-y-auto bg-[#07162e] lg:sticky lg:top-0 lg:flex lg:flex-col">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#06142b] via-[#0b2b60] to-[#0a4f61]" />
        <div className="grid-pattern-light pointer-events-none absolute inset-0 opacity-70" />
        <div className="pointer-events-none absolute -left-24 top-24 h-80 w-80 animate-blob rounded-full bg-ocean-500/30 blur-3xl" />
        <div className="pointer-events-none absolute -right-20 bottom-10 h-96 w-96 animate-blob rounded-full bg-aqua-400/25 blur-3xl [animation-delay:2s]" />

        <div className="relative z-10 flex min-h-full flex-col px-9 py-9 xl:px-12 xl:py-10">
          <Brand variant="light" />

          <div className="my-auto flex flex-col gap-5 py-6">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.18em] text-aqua-100 backdrop-blur">
                <Sparkles className="h-3.5 w-3.5 text-aqua-300" />
                Disaster resilience, reimagined
              </span>
              <h1 className="mt-4 text-[34px] font-extrabold leading-[1.08] tracking-tight text-white xl:text-[43px]">
                When every second counts,{' '}
                <span className="bg-gradient-to-r from-aqua-300 via-sky-200 to-white bg-clip-text text-transparent">
                  clarity saves lives.
                </span>
              </h1>
              <p className="mt-3.5 max-w-md text-[14px] leading-relaxed text-ocean-100/80 xl:text-[15px]">
                One calm, connected workspace for live incident alerts, emergency shelters, relief supplies and response
                teams — so your community is ready before disaster strikes.
              </p>
            </div>

            <div className="mx-auto w-full max-w-[350px] xl:max-w-[410px]">
              <AuthHeroIllustration />
            </div>

            <div className="grid grid-cols-3 gap-3 rounded-3xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur">
              {[
                { value: '24/7', label: 'Live monitoring' },
                { value: '11', label: 'Zones covered' },
                { value: '7+', label: 'Response teams' },
              ].map((item) => (
                <div key={item.label} className="text-center">
                  <p className="text-xl font-extrabold tracking-tight text-white xl:text-2xl">{item.value}</p>
                  <p className="mt-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-ocean-100/60">{item.label}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 text-[11px] font-semibold text-ocean-100/55">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-aqua-300" /> Drillora Control · Chennai Coast
            </span>
            <span className="hidden xl:inline">Prepare · Respond · Recover</span>
          </div>
        </div>
      </section>

      {/* Form panel */}
      <section className="relative flex min-h-screen flex-col overflow-hidden">
        <div className="pointer-events-none absolute -right-24 top-10 h-72 w-72 rounded-full bg-aqua-200/40 blur-3xl" />
        <div className="pointer-events-none absolute -left-24 bottom-0 h-80 w-80 rounded-full bg-ocean-200/40 blur-3xl" />

        <div className="relative flex items-center justify-between px-5 pb-0 pt-6 sm:px-10 lg:justify-end">
          <div className="lg:hidden">
            <Brand />
          </div>
          <div className="hidden items-center gap-2 rounded-full border border-slate-200/80 bg-white/80 px-3.5 py-2 text-[11px] font-bold text-slate-500 shadow-sm backdrop-blur sm:inline-flex">
            <span className="flex h-2 w-2 rounded-full bg-aqua-500" />
            Secure community access
          </div>
        </div>

        <div className="relative flex flex-1 items-center justify-center px-5 py-8 sm:px-10 lg:py-6">
          <div className="w-full max-w-[480px] animate-fade-up">
            <div className="mb-6">
              <div className="mb-2.5 inline-flex items-center gap-2 rounded-full bg-ocean-50 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-ocean-700">
                <span className="h-1.5 w-1.5 rounded-full bg-aqua-500" />
                {isLogin ? 'Welcome back' : 'Join the network'}
              </div>
              <h2 className="text-[28px] font-extrabold leading-tight tracking-tight text-navy-900 sm:text-[32px]">
                {isLogin ? 'Sign in to Drillora' : 'Create your account'}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-500">
                {isLogin
                  ? 'Access live alerts, shelter availability and response tools for your community.'
                  : 'Set up your profile in under a minute and be ready before the next emergency.'}
              </p>
            </div>

            <div className="rounded-[30px] border border-white/90 bg-white/90 p-5 shadow-lift backdrop-blur-sm sm:p-7">
              {error && (
                <div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700 animate-fade-in">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}
              {notice && (
                <div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-ocean-200 bg-ocean-50 px-4 py-3 text-sm font-semibold text-ocean-800 animate-fade-in">
                  <Info className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{notice}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                {!isLogin && (
                  <div>
                    <label className="dr-label" htmlFor="auth-name">
                      Full name
                    </label>
                    <div className="relative">
                      <UserRound className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id="auth-name"
                        className="dr-input !pl-11"
                        value={fullName}
                        onChange={(event) => setFullName(event.target.value)}
                        placeholder="e.g. Ananya Krishnan"
                        autoComplete="name"
                        maxLength={80}
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="dr-label" htmlFor="auth-email">
                    Email address
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="auth-email"
                      type="email"
                      className="dr-input !pl-11"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="you@example.com"
                      autoComplete="email"
                    />
                  </div>
                </div>

                {!isLogin && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="dr-label" htmlFor="auth-phone">
                        Phone <span className="font-medium normal-case tracking-normal text-slate-400">(optional)</span>
                      </label>
                      <div className="relative">
                        <Phone className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          id="auth-phone"
                          className="dr-input !pl-11"
                          value={phone}
                          onChange={(event) => setPhone(event.target.value)}
                          placeholder="+91 98400 00000"
                          autoComplete="tel"
                          maxLength={24}
                        />
                      </div>
                    </div>
                    <div>
                      <label className="dr-label" htmlFor="auth-location">
                        Area / city <span className="font-medium normal-case tracking-normal text-slate-400">(optional)</span>
                      </label>
                      <div className="relative">
                        <MapPin className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          id="auth-location"
                          className="dr-input !pl-11"
                          value={location}
                          onChange={(event) => setLocation(event.target.value)}
                          placeholder="Adyar, Chennai"
                          autoComplete="address-level2"
                          maxLength={120}
                        />
                      </div>
                    </div>
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between">
                    <label className="dr-label" htmlFor="auth-password">
                      Password
                    </label>
                    {isLogin && (
                      <button
                        type="button"
                        onClick={() =>
                          setNotice(
                            'Password resets are handled by your emergency administrator. Write to admin@drillora.app from your registered email.'
                          )
                        }
                        className="mb-1.5 text-xs font-bold text-ocean-600 transition hover:text-ocean-800"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      className="dr-input !pl-11 !pr-12"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder={isLogin ? 'Enter your password' : 'At least 6 characters'}
                      autoComplete={isLogin ? 'current-password' : 'new-password'}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((value) => !value)}
                      className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {!isLogin && password && (
                    <div className="mt-2.5">
                      <div className="flex gap-1.5">
                        {[0, 1, 2, 3].map((index) => (
                          <span
                            key={index}
                            className={cn(
                              'h-1.5 flex-1 rounded-full transition',
                              index < score ? STRENGTH_COLORS[score] : 'bg-slate-200'
                            )}
                          />
                        ))}
                      </div>
                      <p className="mt-1.5 text-[11px] font-semibold text-slate-500">
                        Password strength: <span className="text-slate-700">{STRENGTH_LABELS[score]}</span>
                      </p>
                    </div>
                  )}
                </div>

                {!isLogin && (
                  <>
                    <div>
                      <label className="dr-label" htmlFor="auth-confirm">
                        Confirm password
                      </label>
                      <div className="relative">
                        <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          id="auth-confirm"
                          type={showPassword ? 'text' : 'password'}
                          className="dr-input !pl-11"
                          value={confirmPassword}
                          onChange={(event) => setConfirmPassword(event.target.value)}
                          placeholder="Re-enter your password"
                          autoComplete="new-password"
                        />
                      </div>
                    </div>

                    <div>
                      <span className="dr-label">I am joining as</span>
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        {(
                          [
                            {
                              value: 'citizen',
                              title: 'Community Member',
                              desc: 'Get alerts, book shelter beds and request relief.',
                              icon: Home,
                            },
                            {
                              value: 'volunteer',
                              title: 'Volunteer',
                              desc: 'Support shelters, drills and neighbourhood outreach.',
                              icon: HeartHandshake,
                            },
                          ] as const
                        ).map((option) => {
                          const Icon = option.icon;
                          const selected = role === option.value;
                          return (
                            <button
                              key={option.value}
                              type="button"
                              aria-pressed={selected}
                              onClick={() => setRole(option.value)}
                              className={cn(
                                'relative rounded-2xl border p-3.5 text-left transition',
                                selected
                                  ? 'border-ocean-400 bg-ocean-50/60 ring-4 ring-ocean-500/10'
                                  : 'border-slate-200 bg-white hover:border-ocean-200 hover:bg-slate-50'
                              )}
                            >
                              <div className="flex items-center gap-2.5">
                                <span
                                  className={cn(
                                    'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition',
                                    selected ? 'bg-gradient-to-br from-ocean-600 to-aqua-500 text-white' : 'bg-slate-100 text-slate-500'
                                  )}
                                >
                                  <Icon className="h-4 w-4" />
                                </span>
                                <span className="text-[13px] font-extrabold text-navy-900">{option.title}</span>
                              </div>
                              <p className="mt-2 text-[11px] leading-relaxed text-slate-500">{option.desc}</p>
                              {selected && (
                                <span className="absolute right-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-aqua-500 text-white">
                                  <Check className="h-3 w-3" strokeWidth={3} />
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl bg-slate-50 px-3.5 py-3 text-xs leading-relaxed text-slate-600">
                      <input
                        type="checkbox"
                        checked={acceptedTerms}
                        onChange={(event) => setAcceptedTerms(event.target.checked)}
                        className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 accent-ocean-600"
                      />
                      <span>
                        I agree to use Drillora responsibly, share verified information and follow instructions from
                        local authorities during an emergency.
                      </span>
                    </label>
                  </>
                )}

                {isLogin && (
                  <label className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-slate-600">
                    <input
                      type="checkbox"
                      checked={remember}
                      onChange={(event) => setRemember(event.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 accent-ocean-600"
                    />
                    Keep me signed in on this device
                  </label>
                )}

                <button type="submit" className="dr-btn-primary !w-full !py-3.5 !text-[15px]" disabled={busy}>
                  {loading ? (
                    <>
                      <Spinner className="h-4 w-4" />
                      {isLogin ? 'Signing you in…' : 'Creating your account…'}
                    </>
                  ) : (
                    <>
                      {isLogin ? 'Sign in securely' : 'Create my account'}
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </form>

              {isLogin && (
                <>
                  <div className="my-5 flex items-center gap-3">
                    <span className="h-px flex-1 bg-slate-200" />
                    <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400">
                      or explore instantly
                    </span>
                    <span className="h-px flex-1 bg-slate-200" />
                  </div>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => handleDemo('admin')}
                      disabled={busy}
                      className="group flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 text-left transition hover:-translate-y-0.5 hover:border-ocean-200 hover:shadow-card disabled:opacity-60"
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-ocean-600 to-ocean-500 text-white">
                        {demoLoading === 'admin' ? <Spinner className="h-4 w-4" /> : <ShieldCheck className="h-5 w-5" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[13px] font-extrabold text-navy-900">Admin demo</span>
                        <span className="block truncate text-[11px] font-medium text-slate-500">Full control room access</span>
                      </span>
                      <ArrowRight className="h-4 w-4 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-ocean-600" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDemo('citizen')}
                      disabled={busy}
                      className="group flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 text-left transition hover:-translate-y-0.5 hover:border-aqua-200 hover:shadow-card disabled:opacity-60"
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-aqua-500 to-aqua-600 text-white">
                        {demoLoading === 'citizen' ? <Spinner className="h-4 w-4" /> : <Home className="h-5 w-5" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[13px] font-extrabold text-navy-900">Citizen demo</span>
                        <span className="block truncate text-[11px] font-medium text-slate-500">Alerts, shelters & requests</span>
                      </span>
                      <ArrowRight className="h-4 w-4 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-aqua-600" />
                    </button>
                  </div>
                  <p className="mt-3 text-center text-[11px] font-medium text-slate-400">
                    Demo password for both accounts: <span className="font-bold text-slate-600">Drillora@2026</span>
                  </p>
                </>
              )}

              {!isLogin && (
                <div className="mt-5 flex items-start gap-2.5 rounded-2xl bg-slate-50 px-4 py-3 text-xs leading-relaxed text-slate-500">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-aqua-600" />
                  <span>
                    Coordinator or responder? Ask your district admin to upgrade your role after you register.
                  </span>
                </div>
              )}
            </div>

            <div className="mt-6 flex flex-col items-center gap-2 text-center">
              <p className="text-sm font-semibold text-slate-500">
                {isLogin ? 'New to Drillora?' : 'Already have an account?'}{' '}
                <Link
                  to={isLogin ? '/register' : '/login'}
                  className="font-extrabold text-ocean-700 underline-offset-4 transition hover:text-ocean-900 hover:underline"
                >
                  {isLogin ? 'Create an account' : 'Sign in instead'}
                </Link>
              </p>
              <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                <CheckCircle2 className="h-3.5 w-3.5 text-aqua-500" />
                Protected with encrypted sessions and role-based access
              </p>
            </div>
          </div>
        </div>

        <div className="relative hidden items-center justify-center gap-2 px-6 pb-5 text-[11px] font-medium text-slate-400 sm:flex">
          <LogoMark className="h-4 w-4" />
          © {new Date().getFullYear()} Drillora · Built for resilient communities
        </div>
      </section>
    </div>
  );
}
