import { Suspense } from 'react';

import { Gate } from '@/components/auth/gate';
import { LoginForm } from '@/components/auth/login_form';
import { VerifyEmailToast } from '@/components/auth/verify_email_toast';

export default function LoginPage() {
  return (
    <Gate
      title="Welcome back"
      text="Sign in and your chats are where you left them."
      other={{
        text: 'New here?',
        href: '/register',
        label: 'Create an account',
      }}
    >
      <Suspense fallback={null}>
        <VerifyEmailToast />
      </Suspense>
      <LoginForm />
    </Gate>
  );
}
