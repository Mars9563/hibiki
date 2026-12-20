'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';

import { FormField } from '@/components/form-field';
import { createClient } from '@/lib/supabase/client';

const loginSchema = z.object({
  email: z
    .email('Enter your email address.')
    .transform((v) => v.toLowerCase()),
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
    try {
      const { error } = await createClient().auth.signInWithPassword({
        email,
        password,
      });

      if (error?.message.toLowerCase().includes('email not confirmed')) {
        toast.warning('Your email is not confirmed yet', {
          description: 'Open the link we sent you, then sign in.',
        });
        return;
      }
      if (error) throw error;

      setIsRedirecting(true);
      router.replace('/');
    } catch (error) {
      console.error(error);
      toast.error('You are not signed in', {
        description: 'Check your email and password, then try again.',
      });
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <FormField
        label="Email"
        labelInside
        type="email"
        autoComplete="email"
        error={errors.email?.message}
        {...register('email')}
      />
      <FormField
        label="Password"
        labelInside
        type="password"
        autoComplete="current-password"
        error={errors.password?.message}
        {...register('password')}
      />
      <button
        type="submit"
        className="go red"
        disabled={isSubmitting || isRedirecting}
      >
        {isSubmitting || isRedirecting ? 'Signing in' : 'Sign in'}
      </button>
    </form>
  );
}
