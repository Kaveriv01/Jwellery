import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Gem, Mail, ArrowLeft } from 'lucide-react';
import { authService } from '../../services/authService';
import { getErrorMessage } from '../../lib/utils';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';

const schema = z.object({ email: z.string().email('Please enter a valid email address') });

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) });

  const onSubmit = async (data) => {
    try {
      await authService.forgotPassword(data);
      setSent(true);
      toast.success('Reset link sent.');
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <>
      <Helmet>
        <title>Forgot Password — Tarini</title>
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
              {sent ? 'Check your email' : 'Forgot password?'}
            </CardTitle>
            <CardDescription className="text-xs sm:text-sm text-[#756A63]">
              {sent
                ? `We sent a password reset link to ${getValues('email')}. The link expires in 30 minutes.`
                : 'Enter your registered email address and we will send a password reset link.'}
            </CardDescription>
          </CardHeader>

          <CardContent>
            {sent ? (
              <Link
                to="/login"
                className="inline-flex items-center gap-2 text-sm text-[#8C6D2D] hover:text-[#160B0E] font-medium hover:underline"
              >
                <ArrowLeft size={14} /> Back to sign in
              </Link>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="forgot-email" className="text-xs font-medium text-[#1F1517]">
                    Email address
                  </Label>
                  <div className="relative">
                    <Mail
                      size={15}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-[#756A63]"
                    />
                    <Input
                      {...register('email')}
                      id="forgot-email"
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

                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full h-11 bg-[#160B0E] hover:bg-[#2B151B] text-[#F3E7C4]"
                >
                  {isSubmitting ? 'Sending...' : 'Send reset link'}
                </Button>

                <div className="text-center pt-1">
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-1.5 text-xs text-[#756A63] hover:text-[#160B0E]"
                  >
                    <ArrowLeft size={13} /> Back to sign in
                  </Link>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
