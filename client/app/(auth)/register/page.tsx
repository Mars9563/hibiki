import { Gate } from '@/components/auth/gate';
import { RegisterForm } from '@/components/auth/register_form';

export default function RegisterPage() {
  return (
    <Gate
      sub="Create your account"
      other={{ text: 'Already have one?', href: '/login', label: 'Sign in' }}
    >
      <RegisterForm />
    </Gate>
  );
}
