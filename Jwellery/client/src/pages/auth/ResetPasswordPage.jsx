import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Gem, Lock, Eye, EyeOff, CheckCircle } from 'lucide-react';
import { authService } from '../../services/authService';
import { getErrorMessage } from '../../lib/utils';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';

const schema = z
  .object({
    password: z.string().min(6, 'Password must be at least 6 characters'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const [showPw, setShowPw] = useState(false);
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();
  const token = searchParams.get('token');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) });

  const onSubmit = async (data) => {
    if (!token) {
      toast.error('Invalid or missing reset token.');
      return;
    }
    try {
      await authService.resetPassword({ token, password: data.password });
      setSuccess(true);
      setTimeout(() => navigate('/login'), 2500);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <>
      <Helmet>
        <title>Reset Password — Tarini</title>
      </Helmet>

      <div className="min-h-[100dvh] flex items-center justify-center bg-[#FAF8F5] p-4 sm:p-6">
        <Card className="w-full max-w-md bg-white border-[#DED3C4] shadow-sm rounded-2xl">
          <CardHeader className="space-y-3 pb-4">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#160B0E] flex items-center justify-center">
                <Gem size={15} className="text-[#C5A059]" />
              </div>
              <span className="font-serif text-xl tracking-[0.15em] text-[#160B0E]">TARINI</span>
            </Link>
            <CardTitle className="font-serif text-2xl font-normal text-[#160B0E]">
              {success ? 'Password updated' : 'Set a new password'}
            </CardTitle>
            <CardDescription className="text-xs sm:text-sm text-[#756A63]">
              {success
                ? 'Your password has been updated. Redirecting you to sign in.'
                : 'Choose a new password with at least 6 characters.'}
            </CardDescription>
          </CardHeader>

          <CardContent>
            {success ? (
              <div className="flex flex-col items-start gap-3">
                <CheckCircle size={32} className="text-emerald-600" />
                <Link
                  to="/login"
                  className="text-sm text-[#8C6D2D] hover:text-[#160B0E] font-medium hover:underline"
                >
                  Go to sign in
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="reset-password" className="text-xs font-medium text-[#1F1517]">
                    New password
                  </Label>
                  <div className="relative">
                    <Lock
                      size={15}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-[#756A63]"
                    />
                    <Input
                      {...register('password')}
                      id="reset-password"
                      type={showPw ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Minimum 6 characters"
                      className={`h-11 pl-9 pr-10 bg-white border-[#DED3C4] focus-visible:ring-[#C5A059] ${
                        errors.password ? 'border-red-400 focus-visible:ring-red-400' : ''
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw(!showPw)}
                      aria-label={showPw ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#756A63] hover:text-[#160B0E]"
                    >
                      {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                  {errors.password && (
                    <p className="text-red-500 text-xs">{errors.password.message}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="reset-confirm" className="text-xs font-medium text-[#1F1517]">
                    Confirm password
                  </Label>
                  <div className="relative">
                    <Lock
                      size={15}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-[#756A63]"
                    />
                    <Input
                      {...register('confirmPassword')}
                      id="reset-confirm"
                      type="password"
                      autoComplete="new-password"
                      placeholder="Re-enter password"
                      className={`h-11 pl-9 bg-white border-[#DED3C4] focus-visible:ring-[#C5A059] ${
                        errors.confirmPassword ? 'border-red-400 focus-visible:ring-red-400' : ''
                      }`}
                    />
                  </div>
                  {errors.confirmPassword && (
                    <p className="text-red-500 text-xs">{errors.confirmPassword.message}</p>
                  )}
                </div>

                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full h-11 bg-[#160B0E] hover:bg-[#2B151B] text-[#F3E7C4]"
                >
                  {isSubmitting ? 'Updating...' : 'Update password'}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
