import { useState } from 'react';
import { authApi } from '@/api/authApi';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { useToast } from '@/components/ui/toast';

interface Props {
  staff: { id: string; firstName: string; lastName: string; email?: string | null };
  onClose: () => void;
}

/** Confirms a staff password reset, then shows the temporary password once. */
export function ResetPasswordDialog({ staff, onClose }: Props) {
  const toast = useToast();
  const [resetting, setResetting] = useState(false);
  const [tempPassword, setTempPassword] = useState('');
  const name = `${staff.firstName} ${staff.lastName}`;

  const handleReset = async () => {
    setResetting(true);
    try {
      const { temporaryPassword } = await authApi.resetStaffPassword(staff.id);
      setTempPassword(temporaryPassword);
    } catch (err: any) {
      toast.error('Failed', err?.response?.data?.error?.message || 'Could not reset password.');
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <Card className="max-h-[90vh] w-full max-w-md overflow-y-auto">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">Reset Password</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          {tempPassword ? (
            <>
              <p>
                Temporary password for {name} ({staff.email}):
              </p>
              <p className="select-all break-all rounded-md bg-gray-100 p-3 font-mono">
                {tempPassword}
              </p>
              <p className="text-xs text-muted-foreground">
                Copy it now and share it privately. It won't be shown again, and must be changed at
                next login.
              </p>
              <div className="flex justify-end">
                <Button onClick={onClose}>Done</Button>
              </div>
            </>
          ) : (
            <>
              <p>
                Reset the password for {name}? Their current password will stop working and they
                will be signed out everywhere.
              </p>
              <div className="flex justify-end gap-3">
                <Button variant="outline" onClick={onClose} disabled={resetting}>
                  Cancel
                </Button>
                <Button onClick={handleReset} disabled={resetting}>
                  {resetting ? <Spinner size="sm" /> : 'Reset password'}
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
