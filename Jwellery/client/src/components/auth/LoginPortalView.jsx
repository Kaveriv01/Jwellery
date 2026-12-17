import { useEffect, useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Eye, EyeOff, Mail, Lock, ShieldCheck, ArrowRight, Loader2 } from 'lucide-react';
import { Helmet } from 'react-helmet-async';
import { useAuth } from '../../context/AuthContext';
import { authService } from '../../services/authService';
import { getErrorMessage } from '../../lib/utils';
import { toast } from 'sonner';
import TariniLogo from '../common/TariniLogo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@/components/ui/separator';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';

const schema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email address is required')
    .email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  rememberMe: z.boolean().optional(),
});

/**
 * Shared responsive luxury split-screen sign-in experience for Admin Portal and Customer Storefront.
 * @param {object} props
 * @param {'admin'|'customer'} [props.mode='customer']
 */
export default function LoginPortalView({ mode = 'customer' }) {
  const isAdminMode = mode === 'admin';
  const rememberStorageKey = isAdminMode ? 'tarini_admin_remember_email' : 'tarini_customer_remember_email';

  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState('');
  const { login, isAuthenticated, isAdmin, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || (isAdminMode ? '/admin' : '/');

  useEffect(() => {
    authService.warmup().catch(() => {});
  }, []);

  useEffect(() => {
    if (!loading && isAuthenticated) {
      if (isAdminMode && isAdmin) {
        navigate(from.startsWith('/admin') ? from : '/admin', { replace: true });
      } else if (!isAdminMode) {
        navigate(isAdmin && from === '/' ? '/admin' : from, { replace: true });
      }
    }
  }, [loading, isAuthenticated, isAdmin, isAdminMode, from, navigate]);

  const savedEmail =
    typeof window !== 'undefined' ? localStorage.getItem(rememberStorageKey) || '' : '';

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      email: savedEmail,
      password: '',
      rememberMe: Boolean(savedEmail),
    },
  });

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const res = await login({ email: values.email.trim(), password: values.password });

      if (values.rememberMe) {
        localStorage.setItem(rememberStorageKey, values.email.trim());
      } else {
        localStorage.removeItem(rememberStorageKey);
      }

      if (isAdminMode && res.user?.role !== 'admin') {
        toast.info('Signed in as customer. Redirecting to Tarini store.');
        navigate('/', { replace: true });
        return;
      }

      const target =
        res.user?.role === 'admin'
          ? from.startsWith('/admin') || from === '/'
            ? '/admin'
            : from
          : from;

      toast.success(isAdminMode ? 'Welcome to Tarini Administration.' : 'Signed in successfully.');
      navigate(target, { replace: true });
    } catch (error) {
      if (error?.response?.data?.requiresVerification) {
        navigate('/verify-otp', {
          state: { userId: error.response.data.userId, email: values.email },
        });
        return;
      }
      const msg = getErrorMessage(error);
      setServerError(msg);
      toast.error(msg);
    }
  };

  return (
    <>
      <Helmet>
        <title>{isAdminMode ? 'Admin Sign In — Tarini Fine Jewellery' : 'Sign In — Tarini'}</title>
      </Helmet>

      <div className="min-h-[100dvh] flex flex-col lg:flex-row bg-[#FAF8F5] text-[#292326]">
        {/* Left Branding Section (~52% desktop, balanced tablet, hidden on small mobile) */}
        <div className="hidden md:flex md:w-[46%] lg:w-[52%] relative flex-col justify-between p-10 lg:p-14 xl:p-16 bg-[#1B0B0F] overflow-hidden border-r border-[#C9A45C]/25">
          {/* Background Jewellery Photography & Deep Burgundy Gradient Overlay */}
          <div className="absolute inset-0">
            <img
              src="/images/luxury_login_banner.png"
              alt="Tarini Fine Jewellery crafted collection"
              className="w-full h-full object-cover object-center opacity-30 scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-br from-[#1B0B0F]/95 via-[#2A1018]/80 to-[#1B0B0F]/95" />
            <div
              className="absolute -top-24 -right-24 w-96 h-96 rounded-full pointer-events-none"
              style={{
                background: 'radial-gradient(circle, rgba(201,164,92,0.14) 0%, rgba(27,11,15,0) 70%)',
              }}
            />
          </div>

          {/* Top-Left Brand Mark (Exact Storefront Logo) */}
          <div className="relative z-10 flex items-center justify-between">
            <Link to="/" className="inline-block outline-none focus:outline-none">
              <TariniLogo variant="dark" size="lg" align="left" />
            </Link>
            <div className="hidden xl:flex items-center gap-2 text-[10px] tracking-[0.25em] uppercase text-[#C9A45C]/80">
              <span className="h-px w-8 bg-[#C9A45C]/45" />
              <span>Est. India</span>
            </div>
          </div>

          {/* Center Editorial Copy */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            className="relative z-10 max-w-lg space-y-5 my-8"
          >
            <div className="inline-flex items-center gap-3">
              <span className="h-px w-8 bg-[#C9A45C]" />
              <p className="text-[#C9A45C] text-[11px] font-semibold tracking-[0.28em] uppercase">
                {isAdminMode ? 'Administration Portal' : 'Customer Account'}
              </p>
            </div>

            <div className="space-y-2">
              <h1 className="font-serif text-4xl lg:text-5xl text-white font-normal tracking-tight leading-[1.12]">
                {isAdminMode ? 'Welcome to Tarini' : 'Welcome back to Tarini'}
              </h1>
              <p className="font-serif italic text-xl lg:text-2xl text-[#E8D7B5] font-light leading-snug">
                {isAdminMode
                  ? 'Your Jewellery Business, Beautifully Managed.'
                  : 'Timeless craftsmanship curated for your collection.'}
              </p>
            </div>

            <div className="w-16 h-px bg-gradient-to-r from-[#C9A45C] to-transparent" />

            <p className="text-white/75 text-sm leading-relaxed font-light max-w-md">
              {isAdminMode
                ? 'Access your administrative workspace to manage products, orders, customers, inventory, and business operations.'
                : 'Sign in to view your saved pieces, track insured deliveries, and manage your checkout preferences.'}
            </p>
          </motion.div>

          {/* Bottom Brand Footer */}
          <div className="relative z-10 border-t border-[#C9A45C]/20 pt-5 flex flex-wrap items-center justify-between gap-3 text-xs text-[#E8D7B5]/70">
            <span className="tracking-[0.12em]">
              Crafted with Elegance • Tarini Fine Jewellery
            </span>
            <Link
              to="/"
              className="text-[#C9A45C] hover:text-white transition-colors underline underline-offset-4 text-[11px] tracking-wider uppercase"
            >
              Visit Storefront
            </Link>
          </div>
        </div>

        {/* Right Sign-In Card Section */}
        <div
          className="flex-1 flex flex-col items-center justify-center p-4 sm:p-8 lg:p-12 relative"
          style={{
            background:
              'radial-gradient(circle at top right, rgba(201,164,92,0.08), transparent 45%), #FAF8F5',
          }}
        >
          {/* Compact Mobile Header */}
          <div className="md:hidden w-full max-w-md flex items-center justify-between mb-6 px-1">
            <Link to="/" className="outline-none focus:outline-none">
              <TariniLogo variant="light" size="sm" align="left" />
            </Link>
            <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#9A742B] border border-[#C9A45C]/40 bg-white px-2.5 py-1 rounded-full">
              {isAdminMode ? 'Admin Portal' : 'Sign In'}
            </span>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            className="w-full max-w-md"
          >
            <Card className="w-full bg-white border border-[#EAE3DB] shadow-[0_24px_60px_-24px_rgba(27,11,15,0.14)] rounded-2xl overflow-hidden">
              <div className="h-1 w-full bg-gradient-to-r from-[#1B0B0F] via-[#C9A45C] to-[#1B0B0F]" />

              <CardHeader className="space-y-2.5 pt-7 px-6 sm:px-8 pb-4">
                {/* Small gold decorative brand accent */}
                <div className="flex items-center gap-2">
                  <svg
                    viewBox="0 0 24 24"
                    className="w-3.5 h-3.5 text-[#C9A45C]"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M12 0C12 5.5 16.5 10 22 10C16.5 10 12 14.5 12 24C12 14.5 7.5 10 2 10C7.5 10 12 5.5 12 0Z" />
                  </svg>
                  <span className="h-px w-8 bg-[#C9A45C]/50" />
                  <span className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#9A742B]">
                    {isAdminMode ? 'Tarini Executive' : 'Member Access'}
                  </span>
                </div>

                <CardTitle className="font-serif text-3xl text-[#292326] font-normal tracking-tight">
                  {isAdminMode ? 'Admin Sign In' : 'Sign In'}
                </CardTitle>

                <CardDescription className="text-xs sm:text-sm text-[#777078] leading-relaxed">
                  {isAdminMode ? (
                    'Sign in to access your administration dashboard.'
                  ) : (
                    <>
                      New to Tarini?{' '}
                      <Link
                        to="/register"
                        className="text-[#9A742B] hover:text-[#1B0B0F] font-medium underline underline-offset-4 transition-colors"
                      >
                        Create an account
                      </Link>
                    </>
                  )}
                </CardDescription>
              </CardHeader>

              <CardContent className="px-6 sm:px-8 pb-7 space-y-5">
                {serverError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50/90 px-3.5 py-2.5 text-xs text-red-700"
                  >
                    {serverError}
                  </div>
                )}

                <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
                  {/* Email Field */}
                  <div className="space-y-1.5">
                    <Label htmlFor="login-email" className="text-xs font-medium text-[#292326]">
                      Email address
                    </Label>
                    <div className="relative">
                      <Mail
                        size={15}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#777078]"
                      />
                      <Input
                        {...register('email')}
                        id="login-email"
                        type="email"
                        autoComplete="email"
                        placeholder={isAdminMode ? 'admin@tarini.com' : 'name@example.com'}
                        className={`h-11 pl-10 bg-[#FAF8F5]/60 border-[#EAE3DB] text-[#292326] text-sm rounded-xl transition-colors focus-visible:bg-white focus-visible:ring-[#C9A45C] focus-visible:border-[#C9A45C] ${
                          errors.email ? 'border-red-400 focus-visible:ring-red-400' : ''
                        }`}
                      />
                    </div>
                    {errors.email && (
                      <p className="text-red-600 text-xs">{errors.email.message}</p>
                    )}
                  </div>

                  {/* Password Field */}
                  <div className="space-y-1.5">
                    <Label htmlFor="login-password" className="text-xs font-medium text-[#292326]">
                      Password
                    </Label>
                    <div className="relative">
                      <Lock
                        size={15}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#777078]"
                      />
                      <Input
                        {...register('password')}
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        placeholder="Enter your password"
                        className={`h-11 pl-10 pr-11 bg-[#FAF8F5]/60 border-[#EAE3DB] text-[#292326] text-sm rounded-xl transition-colors focus-visible:bg-white focus-visible:ring-[#C9A45C] focus-visible:border-[#C9A45C] ${
                          errors.password ? 'border-red-400 focus-visible:ring-red-400' : ''
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#777078] hover:text-[#1B0B0F] transition-colors cursor-pointer"
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                    {errors.password && (
                      <p className="text-red-600 text-xs">{errors.password.message}</p>
                    )}
                  </div>

                  {/* Remember Me & Forgot Password */}
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <Controller
                      name="rememberMe"
                      control={control}
                      render={({ field }) => (
                        <div className="flex items-center gap-2">
                          <Checkbox
                            id="remember-me"
                            checked={Boolean(field.value)}
                            onCheckedChange={field.onChange}
                          />
                          <Label
                            htmlFor="remember-me"
                            className="text-xs font-normal text-[#777078] hover:text-[#292326] cursor-pointer select-none"
                          >
                            Remember me
                          </Label>
                        </div>
                      )}
                    />

                    <Link
                      to="/forgot-password"
                      className="text-xs font-medium text-[#9A742B] hover:text-[#1B0B0F] hover:underline underline-offset-4 transition-colors"
                    >
                      Forgot password?
                    </Link>
                  </div>

                  {/* Submit Button */}
                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full h-11 rounded-xl bg-[#1B0B0F] hover:bg-[#2A1018] text-[#FAF8F5] hover:text-[#C9A45C] border border-[#C9A45C]/30 hover:border-[#C9A45C]/75 font-medium text-sm tracking-wide transition-all duration-300 shadow-sm group cursor-pointer"
                  >
                    {isSubmitting ? (
                      <span className="inline-flex items-center gap-2">
                        <Loader2 size={15} className="animate-spin text-[#C9A45C]" />
                        Authenticating...
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-2">
                        <span>{isAdminMode ? 'Sign In to Dashboard' : 'Sign In'}</span>
                        <ArrowRight
                          size={15}
                          className="text-[#C9A45C] transition-transform duration-300 group-hover:translate-x-0.5"
                        />
                      </span>
                    )}
                  </Button>
                </form>

                <Separator className="bg-[#EAE3DB]" />

                {/* Trust Footer */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-[#777078]">
                  <div className="flex items-center gap-2">
                    <ShieldCheck size={14} className="text-[#C9A45C] shrink-0" />
                    <span>{isAdminMode ? 'Secure Admin Access' : 'BIS Hallmarked Gold'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Lock size={13} className="text-[#C9A45C] shrink-0" />
                    <span>Encrypted Authentication</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Mobile footer caption */}
            <p className="md:hidden text-center text-[11px] text-[#777078] mt-5">
              Crafted with Elegance • Tarini Fine Jewellery
            </p>
          </motion.div>
        </div>
      </div>
    </>
  );
}
