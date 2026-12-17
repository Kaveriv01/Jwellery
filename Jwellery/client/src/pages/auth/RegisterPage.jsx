import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Gem, Mail, Lock, User, Phone, CheckCircle2 } from 'lucide-react';
import { Helmet } from 'react-helmet-async';
import { useAuth } from '../../context/AuthContext';
import { authService } from '../../services/authService';
import { getErrorMessage } from '../../lib/utils';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';

const schema = z
  .object({
    name: z.string().min(2, 'Name must be at least 2 characters').max(50),
    email: z.string().email('Please enter a valid email'),
    phone: z
      .string()
      .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number')
      .optional()
      .or(z.literal('')),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export default function RegisterPage() {
  const [showPassword, setShowPassword] = useState(false);
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    authService.warmup().catch(() => {});
  }, []);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
    },
  });

  const onSubmit = async (data) => {
    try {
      const res = await registerUser({
        name: data.name,
        email: data.email,
        phone: data.phone,
        password: data.password,
      });

      if (res?.requiresVerification) {
        toast.success('Account created. Please verify your email.');
        navigate('/verify-otp', { state: { userId: res.userId, email: data.email } });
        return;
      }

      toast.success(`Welcome to Tarini, ${data.name}.`);
      navigate('/', { replace: true });
    } catch (error) {
      toast.error(getErrorMessage(error) || 'Could not create account.');
    }
  };

  return (
    <>
      <Helmet>
        <title>Create Account — Tarini</title>
      </Helmet>

      <div className="min-h-[100dvh] flex bg-[#FAF8F5]">
        {/* Left Brand Panel */}
        <div className="hidden lg:flex lg:w-1/2 bg-[#160B0E] flex-col justify-between p-12 xl:p-16 relative overflow-hidden border-r border-[#C5A059]/20">
          <div className="absolute inset-0">
            <img
              src="https://images.unsplash.com/photo-1603974372039-adc49044b6bd?w=1200&auto=format&fit=crop&q=80"
              alt="Tarini gold and diamond jewellery"
              className="w-full h-full object-cover opacity-25"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#160B0E] via-[#160B0E]/55 to-[#160B0E]/85" />
          </div>

          <div className="relative z-10">
            <Link to="/" className="inline-flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg border border-[#C5A059]/50 bg-[#160B0E]/90 flex items-center justify-center">
                <Gem size={16} className="text-[#C5A059]" />
              </div>
              <div>
                <span className="font-serif text-2xl tracking-[0.18em] text-white block leading-none">
                  TARINI
                </span>
                <span className="text-[10px] uppercase tracking-[0.28em] text-[#C5A059] block mt-1">
                  Fine Jewellery
                </span>
              </div>
            </Link>
          </div>

          <div className="relative z-10 max-w-md space-y-5">
            <h2 className="font-serif text-4xl xl:text-5xl text-white leading-tight font-normal">
              Create your Tarini account
            </h2>
            <p className="text-white/75 text-sm leading-relaxed">
              Save your favourite pieces, check out faster, and receive updates on new gold and diamond collections.
            </p>

            <div className="grid grid-cols-2 gap-3 text-xs text-white/90 pt-1">
              <div className="flex items-center gap-2 bg-white/5 px-3 py-2.5 rounded-lg border border-white/10">
                <CheckCircle2 size={14} className="text-[#C5A059] shrink-0" />
                <span>BIS 916 Hallmark</span>
              </div>
              <div className="flex items-center gap-2 bg-white/5 px-3 py-2.5 rounded-lg border border-white/10">
                <CheckCircle2 size={14} className="text-[#C5A059] shrink-0" />
                <span>Certified Diamonds</span>
              </div>
            </div>
          </div>

          <div className="relative z-10 pt-5 border-t border-white/15 flex items-center justify-between text-xs">
            <p className="text-[#EAD7B0]">Use code WELCOME10 for 10% off your first order</p>
            <Link to="/products" className="text-white hover:text-[#C5A059] underline underline-offset-4">
              Browse collection
            </Link>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="flex-1 flex items-center justify-center p-4 sm:p-8 lg:p-12 overflow-y-auto">
          <Card className="w-full max-w-md bg-white border-[#DED3C4] shadow-sm rounded-2xl my-auto">
            <CardHeader className="space-y-2 pb-4">
              <Link to="/" className="inline-flex items-center gap-2.5 mb-2 lg:hidden">
                <div className="w-8 h-8 rounded-lg bg-[#160B0E] flex items-center justify-center">
                  <Gem size={15} className="text-[#C5A059]" />
                </div>
                <span className="font-serif text-xl tracking-[0.15em] text-[#160B0E]">TARINI</span>
              </Link>
              <CardTitle className="font-serif text-2xl sm:text-3xl font-normal text-[#160B0E]">
                Create account
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm text-[#756A63]">
                Already have an account?{' '}
                <Link
                  to="/login"
                  className="text-[#8C6D2D] hover:text-[#160B0E] font-medium underline underline-offset-4"
                >
                  Sign in
                </Link>
              </CardDescription>
            </CardHeader>

            <CardContent>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <FieldRow id="reg-name" icon={User} label="Full name" error={errors.name?.message}>
                  <Input
                    {...register('name')}
                    id="reg-name"
                    autoComplete="name"
                    placeholder="Ananya Sharma"
                    className={`h-10 sm:h-11 pl-9 bg-white border-[#DED3C4] focus-visible:ring-[#C5A059] ${
                      errors.name ? 'border-red-400 focus-visible:ring-red-400' : ''
                    }`}
                  />
                </FieldRow>

                <FieldRow id="reg-email" icon={Mail} label="Email address" error={errors.email?.message}>
                  <Input
                    {...register('email')}
                    id="reg-email"
                    type="email"
                    autoComplete="email"
                    placeholder="name@example.com"
                    className={`h-10 sm:h-11 pl-9 bg-white border-[#DED3C4] focus-visible:ring-[#C5A059] ${
                      errors.email ? 'border-red-400 focus-visible:ring-red-400' : ''
                    }`}
                  />
                </FieldRow>

                <FieldRow
                  id="reg-phone"
                  icon={Phone}
                  label="Mobile number (optional)"
                  error={errors.phone?.message}
                >
                  <Input
                    {...register('phone')}
                    id="reg-phone"
                    type="tel"
                    autoComplete="tel"
                    placeholder="9876543210"
                    className={`h-10 sm:h-11 pl-9 bg-white border-[#DED3C4] focus-visible:ring-[#C5A059] ${
                      errors.phone ? 'border-red-400 focus-visible:ring-red-400' : ''
                    }`}
                  />
                </FieldRow>

                <FieldRow id="reg-password" icon={Lock} label="Password" error={errors.password?.message}>
                  <Input
                    {...register('password')}
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Minimum 6 characters"
                    className={`h-10 sm:h-11 pl-9 pr-10 bg-white border-[#DED3C4] focus-visible:ring-[#C5A059] ${
                      errors.password ? 'border-red-400 focus-visible:ring-red-400' : ''
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#756A63] hover:text-[#160B0E]"
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </FieldRow>

                <FieldRow
                  id="reg-confirm"
                  icon={Lock}
                  label="Confirm password"
                  error={errors.confirmPassword?.message}
                >
                  <Input
                    {...register('confirmPassword')}
                    id="reg-confirm"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Re-enter password"
                    className={`h-10 sm:h-11 pl-9 bg-white border-[#DED3C4] focus-visible:ring-[#C5A059] ${
                      errors.confirmPassword ? 'border-red-400 focus-visible:ring-red-400' : ''
                    }`}
                  />
                </FieldRow>

                <p className="text-xs text-[#756A63] leading-relaxed">
                  By creating an account, you agree to our{' '}
                  <Link to="/terms" className="text-[#8C6D2D] hover:underline">
                    Terms
                  </Link>{' '}
                  and{' '}
                  <Link to="/privacy" className="text-[#8C6D2D] hover:underline">
                    Privacy Policy
                  </Link>
                  .
                </p>

                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full h-11 bg-[#160B0E] hover:bg-[#2B151B] text-[#F3E7C4] font-medium tracking-wide"
                >
                  {isSubmitting ? 'Creating account...' : 'Create account'}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}

function FieldRow({ id, icon: Icon, label, error, children }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-xs font-medium text-[#1F1517]">
        {label}
      </Label>
      <div className="relative">
        <Icon size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#756A63] z-10" />
        {children}
      </div>
      {error && <p className="text-red-500 text-xs">{error}</p>}
    </div>
  );
}
