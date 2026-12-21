import { Gate } from '@/components/auth/gate';
import { RegisterForm } from '@/components/auth/register_form';

export default function RegisterPage() {
  return (
    <Gate
      title="Create your account"
      text="We email you a link to confirm your address, then you can sign in."
      other={{ text: 'Already have one?', href: '/login', label: 'Sign in' }}
    >
      <RegisterForm />
    </Gate>
  );
}
