'use client';

import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';

import { FormField } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { signal } from '@/features/chat/display/signal';
import { register as registerAccount } from '@/server/actions/auth/register';

const registerSchema = z
  .object({
    name: z.string().trim().nonempty('Enter your name.').max(255),
    username: z
      .string()
      .trim()
      .regex(
        /^[_a-zA-Z][a-zA-Z0-9._]{2,19}$/,
        'Use 3 to 20 letters, numbers, dots or underscores, starting with a letter or underscore.'
      ),
    email: z
      .email('Enter your email address.')
      .transform((v) => v.toLowerCase()),
    password: z
      .string()
      .regex(
        /^(?=.*[a-zA-Z])(?=.*\d).{8,}$/,
        'Use at least 8 characters, with a letter and a number.'
      ),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'The passwords are not the same.',
    path: ['confirmPassword'],
  });

type RegisterValues = z.infer<typeof registerSchema>;

export function RegisterForm() {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      username: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  });

  async function onSubmit(data: RegisterValues) {
    signal.sending('register', 'Creating your account');
    try {
      const formData = new FormData();
      formData.append('name', data.name);
      formData.append('username', data.username);
      formData.append('email', data.email);
      formData.append('password', data.password);

      const response = await registerAccount(formData);
      if (!response.success) {
        signal.failed('register', 'Not created');
        toast.error('Your account was not created', {
          description: response.error || 'Try again in a moment.',
        });
        return;
      }
      signal.sent('register', 'Account created');
      router.push('/login?verify_email=true');
    } catch (error) {
      console.error(error);
      signal.failed('register', 'Not created');
      toast.error('Your account was not created', {
        description: 'Check your connection and try again.',
      });
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <div className="pair">
        <FormField
          label="Name"
          autoComplete="name"
          error={errors.name?.message}
          {...register('name')}
        />
        <FormField
          label="Username"
          hint="Friends find you by this."
          autoComplete="username"
          error={errors.username?.message}
          {...register('username')}
        />
      </div>
      <FormField
        label="Email"
        type="email"
        autoComplete="email"
        error={errors.email?.message}
        {...register('email')}
      />
      <div className="pair">
        <FormField
          label="Password"
          hint="8 or more characters, with a letter and a number."
          type="password"
          autoComplete="new-password"
          error={errors.password?.message}
          {...register('password')}
        />
        <FormField
          label="Password again"
          type="password"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />
      </div>
      <Button
        type="submit"
        variant="destructive"
        className="go mt-1.5 h-12 text-base font-bold"
        disabled={isSubmitting}
      >
        {isSubmitting ? 'Creating your account' : 'Create account'}
      </Button>
    </form>
  );
}
