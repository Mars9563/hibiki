'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';

import { FormField } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { signal } from '@/features/chat/display/signal';
import { createClient } from '@/lib/supabase/client';

const loginSchema = z.object({
  email: z.email('Enter your email address.').transform((v) => v.toLowerCase()),
  password: z.string().min(1, 'Enter your password.'),
});

type LoginValues = z.infer<typeof loginSchema>;

export function LoginForm() {
  const router = useRouter();
  const [isRedirecting, setIsRedirecting] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  async function onSubmit({ email, password }: LoginValues) {
    signal.sending('login', 'Signing in');
    try {
      const { error } = await createClient().auth.signInWithPassword({
        email,
        password,
      });

      if (error?.message.toLowerCase().includes('email not confirmed')) {
        signal.failed('login', 'Not signed in');
        toast.warning('Your email is not confirmed yet', {
          description: 'Open the link we sent you, then sign in.',
        });
        return;
      }
      if (error) throw error;

      signal.sent('login', 'Signed in');
      setIsRedirecting(true);
      router.replace('/');
    } catch (error) {
      console.error(error);
      signal.failed('login', 'Not signed in');
      toast.error('You are not signed in', {
        description: 'Check your email and password, then try again.',
      });
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <FormField
        label="Email"
        type="email"
        autoComplete="email"
        error={errors.email?.message}
        {...register('email')}
      />
      <FormField
        label="Password"
        type="password"
        autoComplete="current-password"
        error={errors.password?.message}
        {...register('password')}
      />
      <Button
        type="submit"
        variant="destructive"
        className="go mt-1.5 h-12 text-base font-bold"
        disabled={isSubmitting || isRedirecting}
      >
        {isSubmitting || isRedirecting ? 'Signing in' : 'Sign in'}
      </Button>
    </form>
  );
}
