import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Eye, EyeOff, Mail, Lock, ShieldCheck, Gem } from 'lucide-react';
import { Helmet } from 'react-helmet-async';
import { useAuth } from '../../context/AuthContext';
import { authService } from '../../services/authService';
import { getErrorMessage } from '../../lib/utils';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';

const schema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/';

  useEffect(() => {
    authService.warmup().catch(() => {});
  }, []);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data) => {
    try {
      const res = await login(data);
      const target = from === '/' && res.user?.role === 'admin' ? '/admin' : from;
      toast.success('Signed in successfully.');
      navigate(target, { replace: true });
    } catch (error) {
      const msg = getErrorMessage(error);
      if (error?.response?.data?.requiresVerification) {
        navigate('/verify-otp', { state: { userId: error.response.data.userId } });
      } else {
        toast.error(msg);
      }
    }
  };

  return (
    <>
      <Helmet>
        <title>Sign In — Tarini</title>
      </Helmet>

      <div className="min-h-[100dvh] flex bg-[#FAF8F5]">
        {/* Left Editorial Brand Panel */}
        <div className="hidden lg:flex lg:w-1/2 relative flex-col justify-between p-12 xl:p-16 bg-[#160B0E] overflow-hidden border-r border-[#C5A059]/20">
          <div className="absolute inset-0">
            <img
              src="/images/luxury_login_banner.png"
              alt="Tarini gold and diamond jewellery"
              className="w-full h-full object-cover opacity-35"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#160B0E] via-[#160B0E]/60 to-[#160B0E]/85" />
          </div>

          <div className="relative z-10">
            <Link to="/" className="inline-flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg border border-[#C5A059]/50 bg-[#160B0E]/90 flex items-center justify-center">
                <Gem size={16} className="text-[#C5A059]" />
              </div>
              <div>
                <span className="font-serif text-2xl text-white tracking-[0.18em] block leading-none">
                  TARINI
                </span>
                <span className="text-[10px] text-[#C5A059] tracking-[0.28em] uppercase mt-1 block">
                  Fine Jewellery
                </span>
              </div>
            </Link>
          </div>

          <div className="relative z-10 space-y-4 max-w-md">
            <p className="text-[#C5A059] text-xs tracking-[0.22em] uppercase font-medium">
              Customer Account
            </p>
            <h2 className="font-serif text-4xl xl:text-5xl text-white leading-tight font-normal">
              Welcome back to Tarini
            </h2>
            <p className="text-white/75 text-sm leading-relaxed">
              View saved pieces, track your orders, and manage delivery addresses from your account.
            </p>
          </div>

          <div className="relative z-10 border-t border-white/15 pt-5 flex flex-wrap gap-x-6 gap-y-2 text-xs text-white/60">
            <span>BIS Hallmarked Gold</span>
            <span>Certified Diamonds</span>
            <span>Insured Delivery</span>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="flex-1 flex items-center justify-center p-4 sm:p-8 lg:p-12">
          <Card className="w-full max-w-md bg-white border-[#DED3C4] shadow-sm rounded-2xl">
            <CardHeader className="space-y-2 pb-4">
              <Link to="/" className="inline-flex items-center gap-2.5 mb-2 lg:hidden">
                <div className="w-8 h-8 rounded-lg bg-[#160B0E] flex items-center justify-center">
                  <Gem size={15} className="text-[#C5A059]" />
                </div>
                <span className="font-serif text-xl tracking-[0.15em] text-[#160B0E]">
                  TARINI
                </span>
              </Link>
              <CardTitle className="font-serif text-2xl sm:text-3xl text-[#160B0E] font-normal">
                Sign in
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm text-[#756A63]">
                New to Tarini?{' '}
                <Link
                  to="/register"
                  className="text-[#8C6D2D] hover:text-[#160B0E] font-medium underline underline-offset-4"
                >
                  Create an account
                </Link>
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-5">
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="email" className="text-xs font-medium text-[#1F1517]">
                    Email address
                  </Label>
                  <div className="relative">
                    <Mail
                      size={15}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-[#756A63]"
                    />
                    <Input
                      {...register('email')}
                      id="email"
                      type="email"
                      autoComplete="email"
                      placeholder="name@example.com"
                      className={`h-11 pl-9 bg-white border-[#DED3C4] focus-visible:ring-[#C5A059] ${
                        errors.email ? 'border-red-400 focus-visible:ring-red-400' : ''
                      }`}
                    />
                  </div>
                  {errors.email && (
                    <p className="text-red-500 text-xs">{errors.email.message}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password" className="text-xs font-medium text-[#1F1517]">
                      Password
                    </Label>
                    <Link
                      to="/forgot-password"
                      className="text-xs text-[#8C6D2D] hover:text-[#160B0E] hover:underline"
                    >
                      Forgot password?
                    </Link>
                  </div>
                  <div className="relative">
                    <Lock
                      size={15}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-[#756A63]"
                    />
                    <Input
                      {...register('password')}
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      className={`h-11 pl-9 pr-10 bg-white border-[#DED3C4] focus-visible:ring-[#C5A059] ${
                        errors.password ? 'border-red-400 focus-visible:ring-red-400' : ''
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#756A63] hover:text-[#160B0E]"
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {errors.password && (
                    <p className="text-red-500 text-xs">{errors.password.message}</p>
                  )}
                </div>

                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full h-11 bg-[#160B0E] hover:bg-[#2B151B] text-[#F3E7C4] font-medium tracking-wide"
                >
                  {isSubmitting ? 'Signing in...' : 'Sign in'}
                </Button>
              </form>

              <Separator className="bg-[#EFE7DC]" />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-[#756A63]">
                <div className="flex items-center gap-2">
                  <ShieldCheck size={14} className="text-[#C5A059] shrink-0" />
                  <span>BIS Hallmarked Gold</span>
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck size={14} className="text-[#C5A059] shrink-0" />
                  <span>Encrypted Checkout</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
