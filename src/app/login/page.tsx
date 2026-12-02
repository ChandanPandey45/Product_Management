'use client';

import { useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

export default function LoginPage() {
  const { user, googleLogin, authLoading, authError } = useAuth();

  useEffect(() => {
    if (user) window.location.replace('/');
  }, [user]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <Card className="w-full max-w-md space-y-5 p-8 text-center">
        <img src="/logo-mark.svg" alt="Tranzita" width={48} height={48} className="mx-auto" />
        <h1 className="text-2xl font-black text-foreground">Sign in to Tranzita Expenses</h1>
        <p className="text-sm text-muted-foreground">Use your authorized Tranzita Google account.</p>
        {authError && <p role="alert" className="text-sm text-destructive">{authError}</p>}
        <Button className="w-full" disabled={authLoading} onClick={() => void googleLogin()}>
          {authLoading ? 'Connecting…' : 'Sign in with Google'}
        </Button>
      </Card>
    </div>
  );
}
