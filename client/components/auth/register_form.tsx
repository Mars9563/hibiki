'use client';

import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';

import { FormField } from '@/components/form-field';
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
    try {
      const formData = new FormData();
      formData.append('name', data.name);
      formData.append('username', data.username);
      formData.append('email', data.email);
      formData.append('password', data.password);

      const response = await registerAccount(formData);
      if (!response.success) {
        toast.error('Your account was not created', {
          description: response.error || 'Try again in a moment.',
        });
        return;
      }
      router.push('/login?verify_email=true');
    } catch (error) {
      console.error(error);
      toast.error('Your account was not created', {
        description: 'Check your connection and try again.',
      });
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <FormField
        label="Name"
        labelInside
        autoComplete="name"
        error={errors.name?.message}
        {...register('name')}
      />
      <FormField
        label="Username"
        labelInside
        autoComplete="username"
        error={errors.username?.message}
        {...register('username')}
      />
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
        autoComplete="new-password"
        error={errors.password?.message}
        {...register('password')}
      />
      <FormField
        label="Password again"
        labelInside
        type="password"
        autoComplete="new-password"
        error={errors.confirmPassword?.message}
        {...register('confirmPassword')}
      />
      <button type="submit" className="go red" disabled={isSubmitting}>
        {isSubmitting ? 'Creating your account' : 'Create account'}
      </button>
    </form>
  );
}
