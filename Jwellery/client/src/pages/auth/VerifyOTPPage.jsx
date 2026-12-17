import { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Gem, RotateCcw } from 'lucide-react';
import { authService } from '../../services/authService';
import { getErrorMessage } from '../../lib/utils';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';

export default function VerifyOTPPage() {
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const inputRefs = useRef([]);
  const location = useLocation();
  const navigate = useNavigate();

  const userId = location.state?.userId;
  const email = location.state?.email;

  useEffect(() => {
    if (!userId) {
      navigate('/register', { replace: true });
    }
  }, [userId, navigate]);

  if (!userId) return null;

  const handleChange = (index, value) => {
    if (value.length > 1) value = value.slice(-1);
    if (!/^\d*$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);
    if (value && index < 5) inputRefs.current[index + 1]?.focus();
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const otpString = otp.join('');
    if (otpString.length !== 6) {
      toast.error('Please enter the 6-digit verification code.');
      return;
    }

    setLoading(true);
    try {
      await authService.verifyOTP({ userId, otp: otpString });
      toast.success('Email verified. Please sign in to continue.');
      navigate('/login');
    } catch (error) {
      toast.error(getErrorMessage(error));
      setOtp(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    try {
      const { data } = await authService.resendOTP({ userId });
      toast.success(data?.message || 'Verification code resent.');
      if (data?.verified) {
        navigate('/login', { replace: true });
      }
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setResending(false);
    }
  };

  return (
    <>
      <Helmet>
        <title>Verify Email — Tarini</title>
      </Helmet>

      <div className="min-h-[100dvh] flex items-center justify-center bg-[#FAF8F5] p-4 sm:p-6">
        <Card className="w-full max-w-md bg-white border-[#DED3C4] shadow-sm rounded-2xl text-center">
          <CardHeader className="space-y-3 pb-4">
            <Link
              to="/"
              className="w-11 h-11 rounded-xl bg-[#160B0E] flex items-center justify-center mx-auto"
            >
              <Gem size={20} className="text-[#C5A059]" />
            </Link>
            <CardTitle className="font-serif text-2xl sm:text-3xl font-normal text-[#160B0E]">
              Verify your email
            </CardTitle>
            <CardDescription className="text-xs sm:text-sm text-[#756A63]">
              Enter the 6-digit code sent to{' '}
              <span className="font-medium text-[#160B0E]">{email || 'your email'}</span>
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="flex justify-center gap-2 sm:gap-2.5">
                {otp.map((digit, index) => (
                  <Input
                    key={index}
                    ref={(el) => (inputRefs.current[index] = el)}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleChange(index, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(index, e)}
                    onFocus={(e) => e.target.select()}
                    aria-label={`Verification digit ${index + 1}`}
                    className={`w-10 h-11 sm:w-12 sm:h-12 text-center text-lg font-semibold p-0 rounded-lg border-[#DED3C4] focus-visible:ring-[#C5A059] ${
                      digit ? 'border-[#C5A059] bg-[#FAF7F2]' : 'bg-white'
                    }`}
                  />
                ))}
              </div>

              <Button
                type="submit"
                disabled={loading || otp.join('').length < 6}
                className="w-full h-11 bg-[#160B0E] hover:bg-[#2B151B] text-[#F3E7C4]"
              >
                {loading ? 'Verifying...' : 'Verify email'}
              </Button>
            </form>

            <div className="space-y-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleResend}
                disabled={resending}
                className="text-xs text-[#756A63] hover:text-[#160B0E]"
              >
                <RotateCcw size={13} />
                {resending ? 'Resending...' : 'Resend code'}
              </Button>
              <p className="text-xs text-[#756A63]">Code expires in 10 minutes.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
