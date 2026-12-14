import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { KeyRound } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { authApi } from '@/api/authApi';

/** Self-service password reset for admins and mentors, using a code sent by SMS. */
export default function ForgotPassword() {
  const location = useLocation();
  const loginPath = location.state?.loginPath === '/mentor/login' ? '/mentor/login' : '/admin/login';
  const [step, setStep] = useState<'email' | 'code' | 'done'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const run = async (action: () => Promise<unknown>, nextStep: 'code' | 'done') => {
    setLoading(true);
    setError('');
    try {
      await action();
      setStep(nextStep);
    } catch (err: any) {
      setError(err?.response?.data?.error?.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const requestCode = (e: React.FormEvent) => {
    e.preventDefault();
    void run(() => authApi.forgotPassword(email), 'code');
  };

  const submitReset = (e: React.FormEvent) => {
    e.preventDefault();
    if (next !== confirm) {
      setError('New passwords do not match.');
      return;
    }
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(next)) {
      setError('Password must be 8+ chars with upper, lower, and a number.');
      return;
    }
    void run(() => authApi.resetPassword({ email, code, newPassword: next }), 'done');
  };

  return (
    <Card className="shadow-sm">
      <CardHeader className="text-center">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-lg bg-black">
          <KeyRound className="h-7 w-7 text-accent-400" />
        </div>
        <CardTitle className="font-display text-2xl text-black">Forgot Password</CardTitle>
        <CardDescription>
          {step === 'email' && "Enter your email and we'll text a code to your registered phone."}
          {step === 'code' &&
            'If this email belongs to an admin or mentor, a 6-digit code is on its way to their phone.'}
          {step === 'done' && 'Your password has been reset.'}
        </CardDescription>
      </CardHeader>

      <CardContent>
        {step === 'email' && (
          <form onSubmit={requestCode} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            {error && <p className="text-sm text-red-500">{error}</p>}
            <Button type="submit" className="w-full" disabled={loading || !email}>
              {loading ? <Spinner size="sm" /> : 'Send code'}
            </Button>
          </form>
        )}

        {step === 'code' && (
          <form onSubmit={submitReset} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="code">Code</Label>
              <Input id="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="new">New Password</Label>
              <Input id="new" type="password" autoComplete="new-password" value={next}
                onChange={(e) => setNext(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm">Confirm New Password</Label>
              <Input id="confirm" type="password" autoComplete="new-password" value={confirm}
                onChange={(e) => setConfirm(e.target.value)} required />
            </div>
            {error && <p className="text-sm text-red-500">{error}</p>}
            <Button type="submit" className="w-full" disabled={loading || code.length !== 6 || !next || !confirm}>
              {loading ? <Spinner size="sm" /> : 'Reset password'}
            </Button>
            <p className="text-center text-xs text-gray-500">
              No code? Check the email address, or ask a super admin to reset your password. You can
              request up to 3 codes an hour.
            </p>
            <Button type="button" variant="outline" className="w-full" disabled={loading}
              onClick={() => { setStep('email'); setCode(''); setError(''); }}>
              Start again
            </Button>
          </form>
        )}

        <div className="mt-6 text-center text-sm">
          <Link to={loginPath} className="font-medium text-brand-500 hover:underline">
            {step === 'done' ? 'Log in with your new password' : 'Back to login'}
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
