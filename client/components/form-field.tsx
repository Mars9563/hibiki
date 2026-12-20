import { useId } from 'react';
import { Input } from '@/components/ui/input';

interface FormFieldProps extends React.ComponentProps<'input'> {
  label: string;
  error?: string;
  /** Keeps the label for screen readers and shows it inside the field. */
  labelInside?: boolean;
}

export function FormField({
  label,
  error,
  labelInside = false,
  ...input
}: FormFieldProps) {
  const id = useId();

  return (
    <div className="grid gap-2">
      <label htmlFor={id} className={labelInside ? 'sr-only' : 'font-medium'}>
        {label}
      </label>
      <Input
        id={id}
        placeholder={labelInside ? label : undefined}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        {...input}
      />
      {error && (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
